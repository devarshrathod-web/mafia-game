import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Room from '../models/Room.js';
import { 
  activeRooms, 
  generateRoomCode, 
  assignRoles, 
  processNightActions, 
  processDayVotes, 
  checkWinCondition, 
  saveGameResults 
} from '../utils/gameEngine.js';
import { activeGamesTracker } from '../controllers/adminController.js';

// Reconnection tracking
const userToRoomMap = new Map(); // userId -> roomCode
const disconnectTimeouts = new Map(); // userId -> setTimeout ID

// Bind the active games tracker for the admin panel stats
activeGamesTracker.getActiveGames = () => {
  return Array.from(activeRooms.values()).map(r => ({
    roomCode: r.roomCode,
    roomName: r.settings.roomName,
    phase: r.phase,
    dayCount: r.dayCount,
    playersCount: r.players.length,
    aliveCount: r.players.filter(p => p.alive).length,
    status: r.status
  }));
};

const socketHandler = (io) => {
  // Middleware to authenticate socket connections via JWT
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error: Token missing'));
      }
      
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'mafiaverse_super_secret_key');
      const user = await User.findById(decoded.id).select('-password');
      
      if (!user) {
        return next(new Error('Authentication error: User not found'));
      }
      if (user.isBanned) {
        return next(new Error('Authentication error: User is banned'));
      }
      
      socket.user = user;
      next();
    } catch (err) {
      console.error('Socket authentication failed:', err.message);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user._id.toString();
    const username = socket.user.username;
    console.log(`🔌 Player connected: ${username} (${socket.id})`);

    // Check if user is reconnecting to an active game
    if (userToRoomMap.has(userId)) {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      
      if (room) {
        // Clear disconnect timeout
        if (disconnectTimeouts.has(userId)) {
          clearTimeout(disconnectTimeouts.get(userId));
          disconnectTimeouts.delete(userId);
          console.log(`🔄 User ${username} reconnected within grace period.`);
        }

        // Re-associate socket ID
        const player = room.players.find(p => p.userId.toString() === userId);
        if (player) {
          player.socketId = socket.id;
          player.disconnected = false;
        }

        socket.join(roomCode);
        
        // Emit reconnect notice to others
        socket.to(roomCode).emit('player-reconnected', { userId, username });

        // Send full sync state to the reconnected user
        socket.emit('reconnect-sync', getSyncState(room, userId));
      } else {
        userToRoomMap.delete(userId);
      }
    }

    // Helper: Build localized synced room state payload
    function getSyncState(room, requestUserId) {
      const activePlayer = room.players.find(p => p.userId.toString() === requestUserId);
      const isMafia = activePlayer?.role === 'Mafia';
      
      // Sanitized players array (hide roles unless game-over or same mafia, or requested by spectator/self)
      const sanitizedPlayers = room.players.map(p => {
        let role = null;
        // Rules to expose roles
        if (room.phase === 'game-over') {
          role = p.role;
        } else if (p.userId.toString() === requestUserId) {
          role = p.role; // see own role
        } else if (isMafia && p.role === 'Mafia') {
          role = p.role; // mafias see each other
        }

        return {
          userId: p.userId,
          username: p.username,
          avatar: p.avatar,
          alive: p.alive,
          ready: p.ready,
          disconnected: p.disconnected,
          role: role // exposed conditionally
        };
      });

      // Hide active night actions of others unless mafia action view is requested
      let actionsLeft = false;
      if (room.phase === 'night' && activePlayer && activePlayer.alive) {
        if (activePlayer.role === 'Mafia' && !room.actions.mafia[requestUserId]) actionsLeft = true;
        if (activePlayer.role === 'Doctor' && !room.actions.doctor) actionsLeft = true;
        if (activePlayer.role === 'Detective' && !room.actions.detective) actionsLeft = true;
      }

      return {
        roomCode: room.roomCode,
        phase: room.phase,
        dayCount: room.dayCount,
        timer: room.timer,
        players: sanitizedPlayers,
        host: room.host,
        settings: room.settings,
        status: room.status,
        myRole: activePlayer?.role || null,
        myAlive: activePlayer?.alive ?? false,
        actionsLeft,
        nightResults: room.nightResults,
        gameHistory: room.gameHistory
      };
    }

    // Helper: broadcast full synced state to everyone in room (localized per client)
    function broadcastRoomState(room) {
      room.players.forEach(p => {
        if (p.socketId && !p.disconnected) {
          io.to(p.socketId).emit('room-state-update', getSyncState(room, p.userId.toString()));
        }
      });
      // Spectators just receive general view (can't see roles)
      io.to(`spectators-${room.roomCode}`).emit('room-state-update', getSyncState(room, null));
    }

    // Helper: start timer for a room phase
    function startPhaseTimer(room, duration, onExpire) {
      if (room.timerInterval) {
        clearInterval(room.timerInterval);
      }
      room.timer = duration;
      
      // Broadcast initial timer tick
      io.to(room.roomCode).to(`spectators-${room.roomCode}`).emit('timer-tick', room.timer);

      room.timerInterval = setInterval(async () => {
        room.timer--;
        io.to(room.roomCode).to(`spectators-${room.roomCode}`).emit('timer-tick', room.timer);
        
        if (room.timer <= 0) {
          clearInterval(room.timerInterval);
          room.timerInterval = null;
          await onExpire();
        }
      }, 1000);
    }

    // Helper: auto-advance checker for Night Actions
    function checkAllNightActionsSubmitted(room) {
      const alivePlayers = room.players.filter(p => p.alive);
      
      const mafias = alivePlayers.filter(p => p.role === 'Mafia');
      const docAlive = alivePlayers.some(p => p.role === 'Doctor');
      const detAlive = alivePlayers.some(p => p.role === 'Detective');

      // Check mafia
      const mafiaSubmitted = mafias.every(m => room.actions.mafia[m.userId.toString()]);
      // Check doc
      const docSubmitted = !docAlive || room.actions.doctor !== null;
      // Check det
      const detSubmitted = !detAlive || room.actions.detective !== null;

      if (mafiaSubmitted && docSubmitted && detSubmitted) {
        // Trigger timer expiration early!
        if (room.timerInterval) {
          clearInterval(room.timerInterval);
          room.timerInterval = null;
        }
        transitionToDay(room);
      }
    }

    // Helper: auto-advance checker for Day Voting
    function checkAllVotesSubmitted(room) {
      const alivePlayers = room.players.filter(p => p.alive);
      const votersCount = Object.keys(room.votes).length;

      if (votersCount >= alivePlayers.length) {
        // Trigger early voting completion!
        if (room.timerInterval) {
          clearInterval(room.timerInterval);
          room.timerInterval = null;
        }
        resolveVoting(room);
      }
    }

    // Phase Transitions
    async function transitionToNight(room) {
      room.phase = 'night';
      room.votes = {};
      room.actions = { mafia: {}, doctor: null, detective: null };
      room.gameHistory.push(`Night ${room.dayCount} has started. Secret roles are choosing their targets.`);
      
      broadcastRoomState(room);
      
      startPhaseTimer(room, room.settings.timerDuration, () => {
        transitionToDay(room);
      });
    }

    async function transitionToDay(room) {
      const { killedPlayer, detectiveResult } = processNightActions(room);
      
      room.phase = 'day-discussion';
      broadcastRoomState(room);

      // Send private detective investigation result
      if (detectiveResult && detectiveResult.detectiveUserId) {
        const detPlayer = room.players.find(p => p.userId.toString() === detectiveResult.detectiveUserId);
        if (detPlayer && detPlayer.socketId) {
          io.to(detPlayer.socketId).emit('detective-result', {
            targetUsername: detectiveResult.targetUsername,
            isMafia: detectiveResult.isMafia
          });
        }
      }

      // Check win conditions after night kills
      const winTeam = checkWinCondition(room);
      if (winTeam) {
        endGame(room, winTeam);
        return;
      }

      startPhaseTimer(room, 120, () => {
        transitionToVoting(room);
      });
    }

    function transitionToVoting(room) {
      room.phase = 'voting';
      room.votes = {};
      room.gameHistory.push(`Day ${room.dayCount} Voting has commenced. Cast your votes to eliminate players.`);
      
      broadcastRoomState(room);

      startPhaseTimer(room, 60, () => {
        resolveVoting(room);
      });
    }

    async function resolveVoting(room) {
      const { eliminatedPlayer, isTie } = processDayVotes(room);

      broadcastRoomState(room);

      // Send announcements of voting results
      if (eliminatedPlayer) {
        io.to(room.roomCode).emit('announcement', {
          title: 'Player Eliminated',
          message: `💀 ${eliminatedPlayer.username} was voted out and was a ${eliminatedPlayer.role}.`
        });
      } else if (isTie) {
        io.to(room.roomCode).emit('announcement', {
          title: 'Voting Tie',
          message: '⚖️ Voting resulted in a tie. No one was eliminated.'
        });
      } else {
        io.to(room.roomCode).emit('announcement', {
          title: 'No Elimination',
          message: '⌛ No votes were cast or voting was skipped. No one was eliminated.'
        });
      }

      // Check win condition
      const winTeam = checkWinCondition(room);
      if (winTeam) {
        endGame(room, winTeam);
        return;
      }

      // Start next Night cycle
      room.dayCount += 1;
      setTimeout(() => {
        transitionToNight(room);
      }, 5000); // 5s transition buffer for users to view announcement
    }

    async function endGame(room, winner) {
      room.phase = 'game-over';
      room.status = 'finished';
      if (room.timerInterval) {
        clearInterval(room.timerInterval);
        room.timerInterval = null;
      }
      room.gameHistory.push(`Game Over! Winner: ${winner}.`);

      // Write results to database and update player profiles
      await saveGameResults(room, winner);

      broadcastRoomState(room);

      // Cleanup userToRoom mappings so they don't reconnect to finished games
      room.players.forEach(p => {
        userToRoomMap.delete(p.userId.toString());
      });
    }

    // EVENT: create-room
    socket.on('create-room', async (settings) => {
      try {
        const roomCode = generateRoomCode();
        
        // Create Room document in DB
        const roomDB = await Room.create({
          roomCode,
          host: socket.user._id,
          players: [socket.user._id],
          settings: {
            roomName: settings.roomName || `${username}'s Room`,
            maxPlayers: settings.maxPlayers || 10,
            isPrivate: settings.isPrivate || false,
            password: settings.password || '',
            numMafia: settings.numMafia || 2,
            timerDuration: settings.timerDuration || 60
          }
        });

        // Setup in-memory Room state
        const inMemoryRoom = {
          roomCode,
          status: 'waiting',
          players: [{
            userId: socket.user._id,
            username: socket.user.username,
            avatar: socket.user.avatar,
            socketId: socket.id,
            role: null,
            alive: true,
            ready: true, // host is ready
            disconnected: false
          }],
          host: socket.user._id,
          settings: roomDB.settings,
          phase: 'lobby',
          dayCount: 0,
          timer: 0,
          timerInterval: null,
          votes: {},
          actions: { mafia: {}, doctor: null, detective: null },
          nightResults: { killed: [], saved: [] },
          gameHistory: [`Lobby created by ${username}.`],
          createdAt: Date.now()
        };

        activeRooms.set(roomCode, inMemoryRoom);
        userToRoomMap.set(userId, roomCode);

        socket.join(roomCode);
        socket.emit('room-created', getSyncState(inMemoryRoom, userId));
        console.log(`Room ${roomCode} created successfully.`);

      } catch (err) {
        console.error('Create room socket error:', err);
        socket.emit('error', { message: 'Failed to create room.' });
      }
    });

    // EVENT: join-room
    socket.on('join-room', async ({ roomCode, password }) => {
      const code = roomCode.toUpperCase();
      const room = activeRooms.get(code);

      if (!room) {
        return socket.emit('error', { message: 'Room not found.' });
      }

      if (room.players.length >= room.settings.maxPlayers) {
        return socket.emit('error', { message: 'Room is full.' });
      }

      if (room.settings.isPrivate && room.settings.password !== password) {
        return socket.emit('error', { message: 'Incorrect password.' });
      }

      // If game is in progress, join as Spectator
      if (room.status === 'playing') {
        socket.join(`spectators-${code}`);
        socket.emit('spectate-sync', getSyncState(room, null));
        io.to(code).to(`spectators-${code}`).emit('chat-message', {
          username: 'System',
          text: `👁️ ${username} joined as a spectator.`,
          channel: 'lobby'
        });
        return;
      }

      // Check if user already in room
      const alreadyInRoom = room.players.find(p => p.userId.toString() === userId);
      if (alreadyInRoom) {
        alreadyInRoom.socketId = socket.id;
        alreadyInRoom.disconnected = false;
      } else {
        room.players.push({
          userId: socket.user._id,
          username: socket.user.username,
          avatar: socket.user.avatar,
          socketId: socket.id,
          role: null,
          alive: true,
          ready: false,
          disconnected: false
        });
        
        // Update DB entry
        await Room.updateOne({ roomCode: code }, { $push: { players: socket.user._id } });
      }

      userToRoomMap.set(userId, code);
      socket.join(code);
      
      room.gameHistory.push(`${username} joined the room.`);
      
      broadcastRoomState(room);
      console.log(`Player ${username} joined Room ${code}`);
    });

    // EVENT: player-ready
    socket.on('player-ready', ({ isReady }) => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room) return;

      const player = room.players.find(p => p.userId.toString() === userId);
      if (player) {
        player.ready = isReady;
        broadcastRoomState(room);
      }
    });

    // EVENT: start-game
    socket.on('start-game', async () => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room) return;

      // Checks: Host only, minimum players count
      if (room.host.toString() !== userId) {
        return socket.emit('error', { message: 'Only the host can start the game.' });
      }

      const notReady = room.players.filter(p => !p.ready);
      if (notReady.length > 0) {
        return socket.emit('error', { message: 'All players must be ready to start.' });
      }

      if (room.players.length < 4) {
        return socket.emit('error', { message: 'Game requires at least 4 players.' });
      }

      try {
        room.status = 'playing';
        room.dayCount = 1;
        room.phase = 'role-assignment';
        
        // Randomly assign roles (Mafia, Doctor, Detective, Villager)
        assignRoles(room.players, room.settings.numMafia);
        
        // Update Room status in database
        await Room.updateOne({ roomCode: room.roomCode }, { status: 'playing' });
        
        room.gameHistory.push('Game started! Roles have been assigned.');
        
        // Broadcast role updates
        broadcastRoomState(room);

        // Transition from Role Assignment to Night 1 after 7 seconds
        setTimeout(() => {
          transitionToNight(room);
        }, 7000);

      } catch (err) {
        console.error('Start game socket error:', err);
        socket.emit('error', { message: 'Failed to start game.' });
      }
    });

    // EVENT: night-action
    socket.on('night-action', ({ targetUserId }) => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room || room.phase !== 'night') return;

      const player = room.players.find(p => p.userId.toString() === userId);
      if (!player || !player.alive) return;

      if (player.role === 'Mafia') {
        room.actions.mafia[userId] = targetUserId;
        // Broadcast Mafia selection to other Mafia members
        const mafiaSids = room.players.filter(p => p.role === 'Mafia' && p.alive).map(p => p.socketId);
        mafiaSids.forEach(sid => {
          if (sid) {
            io.to(sid).emit('mafia-target-selected', { mafiaUserId: userId, targetUserId });
          }
        });
        socket.emit('action-acknowledged', { success: true, targetUserId });
        checkAllNightActionsSubmitted(room);
      } 
      else if (player.role === 'Doctor') {
        room.actions.doctor = targetUserId;
        socket.emit('action-acknowledged', { success: true, targetUserId });
        checkAllNightActionsSubmitted(room);
      } 
      else if (player.role === 'Detective') {
        room.actions.detective = targetUserId;
        socket.emit('action-acknowledged', { success: true, targetUserId });
        checkAllNightActionsSubmitted(room);
      }
    });

    // EVENT: vote-player
    socket.on('vote-player', ({ votedUserId }) => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room || room.phase !== 'voting') return;

      const player = room.players.find(p => p.userId.toString() === userId);
      if (!player || !player.alive) return;

      room.votes[userId] = votedUserId;
      
      // Broadcast current votes publicly
      io.to(room.roomCode).to(`spectators-${room.roomCode}`).emit('vote-cast', { voterId: userId, votedId: votedUserId });

      // Send local confirmation
      socket.emit('vote-acknowledged', { success: true, votedUserId });

      checkAllVotesSubmitted(room);
    });

    // EVENT: chat-message
    socket.on('chat-message', ({ text }) => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room) return;

      const player = room.players.find(p => p.userId.toString() === userId);
      
      // Determine Chat Channel Routing: Lobby, Day, Mafia, Dead
      let channel = 'lobby';
      
      if (room.status === 'playing') {
        if (!player || !player.alive) {
          channel = 'dead'; // Dead player / Spectators can only chat in Dead Channel
        } else if (room.phase === 'night') {
          if (player.role === 'Mafia') {
            channel = 'mafia'; // Mafia private night chat
          } else {
            // Citizens cannot talk during the night
            return socket.emit('error', { message: 'Citizens cannot speak during the night phase.' });
          }
        } else {
          channel = 'day'; // Alive player speaking during the day
        }
      }

      const messagePayload = {
        userId,
        username,
        avatar: socket.user.avatar,
        text,
        channel,
        timestamp: new Date()
      };

      if (channel === 'lobby' || channel === 'day') {
        // Send to everyone in room and spectators
        io.to(room.roomCode).to(`spectators-${room.roomCode}`).emit('chat-message', messagePayload);
      } 
      else if (channel === 'mafia') {
        // Send only to alive Mafia members
        const mafiaPlayers = room.players.filter(p => p.role === 'Mafia' && p.alive);
        mafiaPlayers.forEach(p => {
          if (p.socketId) io.to(p.socketId).emit('chat-message', messagePayload);
        });
      } 
      else if (channel === 'dead') {
        // Send only to dead players and spectators
        const deadPlayers = room.players.filter(p => !p.alive);
        deadPlayers.forEach(p => {
          if (p.socketId) io.to(p.socketId).emit('chat-message', messagePayload);
        });
        // Also send to active spectators
        io.to(`spectators-${room.roomCode}`).emit('chat-message', messagePayload);
      }
    });

    // EVENT: change-settings (Lobby settings updates)
    socket.on('change-settings', async (newSettings) => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room || room.status !== 'waiting') return;

      if (room.host.toString() !== userId) {
        return socket.emit('error', { message: 'Only host can edit settings.' });
      }

      room.settings = {
        roomName: newSettings.roomName || room.settings.roomName,
        maxPlayers: newSettings.maxPlayers || room.settings.maxPlayers,
        isPrivate: newSettings.isPrivate !== undefined ? newSettings.isPrivate : room.settings.isPrivate,
        password: newSettings.password !== undefined ? newSettings.password : room.settings.password,
        numMafia: newSettings.numMafia || room.settings.numMafia,
        timerDuration: newSettings.timerDuration || room.settings.timerDuration
      };

      // Update DB
      await Room.updateOne({ roomCode: room.roomCode }, { settings: room.settings });

      broadcastRoomState(room);
    });

    // EVENT: kick-player
    socket.on('kick-player', ({ kickUserId }) => {
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      if (!room || room.status !== 'waiting') return;

      if (room.host.toString() !== userId) {
        return socket.emit('error', { message: 'Only the host can kick players.' });
      }

      const playerToKick = room.players.find(p => p.userId.toString() === kickUserId);
      if (playerToKick) {
        const kickedSid = playerToKick.socketId;
        room.players = room.players.filter(p => p.userId.toString() !== kickUserId);
        userToRoomMap.delete(kickUserId);

        if (kickedSid) {
          io.to(kickedSid).emit('kicked');
          const kickedSocket = io.sockets.sockets.get(kickedSid);
          if (kickedSocket) kickedSocket.leave(roomCode);
        }

        Room.updateOne({ roomCode: room.roomCode }, { $pull: { players: kickUserId } }).exec();
        room.gameHistory.push(`${playerToKick.username} was kicked from the room.`);
        broadcastRoomState(room);
      }
    });

    // EVENT: invite-friend
    socket.on('invite-friend', ({ friendId }) => {
      const roomCode = userToRoomMap.get(userId);
      if (!roomCode) return;

      // Find friend's active socket connection
      let friendSocket = null;
      for (const [sid, sock] of io.sockets.sockets.entries()) {
        if (sock.user && sock.user._id.toString() === friendId) {
          friendSocket = sock;
          break;
        }
      }

      if (friendSocket) {
        friendSocket.emit('game-invite', {
          hostName: username,
          roomCode
        });
      }
    });

    // EVENT: leave-room
    socket.on('leave-room', () => {
      handleUserLeavingRoom();
    });

    // EVENT: disconnect
    socket.on('disconnect', () => {
      console.log(`🔌 Player disconnected temporarily: ${username} (${socket.id})`);
      
      const roomCode = userToRoomMap.get(userId);
      const room = activeRooms.get(roomCode);
      
      if (room) {
        const player = room.players.find(p => p.userId.toString() === userId);
        if (player) {
          player.disconnected = true;
          
          // If the game is not yet started, remove player immediately
          if (room.status === 'waiting') {
            handleUserLeavingRoom();
            return;
          }

          // If the game is ongoing, trigger a 30s grace period for reconnection
          const timeoutId = setTimeout(async () => {
            console.log(`⌛ Grace period expired for ${username}. Removing from active room.`);
            
            // Mark them as dead/inactive
            player.alive = false;
            userToRoomMap.delete(userId);
            room.gameHistory.push(`${username} disconnected permanently and is eliminated.`);

            // Check if game should end
            const winTeam = checkWinCondition(room);
            if (winTeam) {
              await endGame(room, winTeam);
            } else {
              broadcastRoomState(room);
            }
          }, 30000); // 30 seconds

          disconnectTimeouts.set(userId, timeoutId);
          broadcastRoomState(room);
        }
      }
    });

    // Handle user completely leaving a room (manual or immediate pre-game disconnect)
    async function handleUserLeavingRoom() {
      const roomCode = userToRoomMap.get(userId);
      if (!roomCode) return;

      const room = activeRooms.get(roomCode);
      if (!room) return;

      // Remove player
      room.players = room.players.filter(p => p.userId.toString() !== userId);
      userToRoomMap.delete(userId);
      socket.leave(roomCode);

      await Room.updateOne({ roomCode: roomCode }, { $pull: { players: userId } });

      room.gameHistory.push(`${username} left the room.`);

      if (room.players.length === 0) {
        // Room empty: delete it!
        console.log(`🧹 Room ${roomCode} is empty. Cleaning up.`);
        if (room.timerInterval) clearInterval(room.timerInterval);
        activeRooms.delete(roomCode);
        await Room.deleteOne({ roomCode });
      } else {
        // Re-assign host if host left
        if (room.host.toString() === userId) {
          const newHost = room.players[0];
          room.host = newHost.userId;
          room.gameHistory.push(`${newHost.username} is now the host.`);
          await Room.updateOne({ roomCode }, { host: newHost.userId });
        }
        broadcastRoomState(room);
      }
      
      socket.emit('left-room-success');
    }

  });
};

export default socketHandler;
