import User from '../models/User.js';
import Game from '../models/Game.js';
import Room from '../models/Room.js';

// In-memory tracker for all active rooms and their gameplay state
export const activeRooms = new Map();

/**
 * Generate a unique 6-character room code (e.g., ABC123)
 */
export const generateRoomCode = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
};

/**
 * Assign roles randomly based on settings
 */
export const assignRoles = (players, numMafia) => {
  const shuffled = [...players].sort(() => 0.5 - Math.random());
  
  // Decide role counts
  // Minimum players is 4.
  // 1 Doctor, 1 Detective, numMafia Mafia, rest Villagers.
  const total = shuffled.length;
  let mafiaCount = Math.max(1, Math.min(numMafia, Math.floor(total / 2) - 1));
  let doctorCount = 1;
  let detectiveCount = 1;

  if (total < 4) {
    // Fallback for debugging/testing
    mafiaCount = 1;
    doctorCount = 0;
    detectiveCount = 0;
  }

  const roleAssignments = [];
  for (let i = 0; i < total; i++) {
    if (i < mafiaCount) {
      roleAssignments.push('Mafia');
    } else if (i < mafiaCount + doctorCount) {
      roleAssignments.push('Doctor');
    } else if (i < mafiaCount + doctorCount + detectiveCount) {
      roleAssignments.push('Detective');
    } else {
      roleAssignments.push('Villager');
    }
  }

  // Shuffle roles again
  const finalRoles = roleAssignments.sort(() => 0.5 - Math.random());

  players.forEach((player, index) => {
    player.role = finalRoles[index];
    player.alive = true;
    player.socketId = player.socketId || ''; // Keep socket connection track
  });
};

/**
 * Processes night actions and returns results
 */
export const processNightActions = (room) => {
  const alivePlayers = room.players.filter(p => p.alive);
  const mafiaPlayers = alivePlayers.filter(p => p.role === 'Mafia');
  
  // 1. Resolve Mafia Target
  // Collect all mafia actions: maps mafiaUserId -> targetUserId
  const mafiaVotes = {};
  Object.values(room.actions.mafia).forEach(targetId => {
    if (targetId) {
      mafiaVotes[targetId] = (mafiaVotes[targetId] || 0) + 1;
    }
  });

  let mafiaTarget = null;
  let maxVotes = 0;
  Object.entries(mafiaVotes).forEach(([targetId, votes]) => {
    if (votes > maxVotes) {
      maxVotes = votes;
      mafiaTarget = targetId;
    } else if (votes === maxVotes) {
      // In case of tie, select the target that is of an earlier player in list
      mafiaTarget = targetId;
    }
  });

  // 2. Resolve Doctor Protection
  const doctorTarget = room.actions.doctor;

  // 3. Calculate Night Results
  let killedPlayer = null;
  if (mafiaTarget) {
    if (mafiaTarget === doctorTarget) {
      // Saved by Doctor!
      room.nightResults = {
        killed: [],
        saved: [mafiaTarget]
      };
      const savedUser = room.players.find(p => p.userId.toString() === mafiaTarget);
      room.gameHistory.push(`Night ${room.dayCount}: Mafia tried to kill ${savedUser ? savedUser.username : 'someone'}, but they were saved by the Doctor.`);
    } else {
      // Killed!
      const playerToKill = room.players.find(p => p.userId.toString() === mafiaTarget);
      if (playerToKill) {
        playerToKill.alive = false;
        killedPlayer = playerToKill;
        room.nightResults = {
          killed: [mafiaTarget],
          saved: []
        };
        room.gameHistory.push(`Night ${room.dayCount}: Mafia killed ${playerToKill.username}.`);
      }
    }
  } else {
    room.nightResults = { killed: [], saved: [] };
    room.gameHistory.push(`Night ${room.dayCount}: No action was taken by the Mafia.`);
  }

  // 4. Resolve Detective Investigation
  let detectiveResult = null;
  const detectiveTarget = room.actions.detective;
  if (detectiveTarget) {
    const targetPlayer = room.players.find(p => p.userId.toString() === detectiveTarget);
    if (targetPlayer) {
      detectiveResult = {
        detectiveUserId: room.players.find(p => p.role === 'Detective' && p.alive)?.userId.toString(),
        targetUsername: targetPlayer.username,
        isMafia: targetPlayer.role === 'Mafia' ? 'Mafia' : 'Not Mafia'
      };
      room.gameHistory.push(`Night ${room.dayCount}: The Detective investigated ${targetPlayer.username}.`);
    }
  }

  return { killedPlayer, detectiveResult };
};

/**
 * Count day votes and determine outcome
 */
export const processDayVotes = (room) => {
  const voteCounts = {};
  const alivePlayers = room.players.filter(p => p.alive);
  
  // Votes map: voterId -> votedId. Skip votes mapped to 'skip'
  let skipCount = 0;
  Object.entries(room.votes).forEach(([voterId, votedId]) => {
    if (votedId === 'skip') {
      skipCount++;
    } else if (votedId) {
      voteCounts[votedId] = (voteCounts[votedId] || 0) + 1;
    }
  });

  let highestVotes = 0;
  let eliminatedId = null;
  let isTie = false;
  let tiedIds = [];

  Object.entries(voteCounts).forEach(([playerId, votes]) => {
    if (votes > highestVotes) {
      highestVotes = votes;
      eliminatedId = playerId;
      isTie = false;
      tiedIds = [playerId];
    } else if (votes === highestVotes) {
      isTie = true;
      tiedIds.push(playerId);
    }
  });

  // If Skip votes are higher or equal to highest player votes, no one is eliminated
  if (skipCount >= highestVotes && skipCount > 0) {
    room.gameHistory.push(`Day ${room.dayCount}: Players voted to skip. No one was eliminated.`);
    return { eliminatedPlayer: null, isTie: false, skipped: true };
  }

  if (isTie && highestVotes > 0) {
    const tiedNames = tiedIds.map(id => room.players.find(p => p.userId.toString() === id)?.username).join(', ');
    room.gameHistory.push(`Day ${room.dayCount}: Voting ended in a tie between [${tiedNames}]. No one was eliminated.`);
    return { eliminatedPlayer: null, isTie: true, skipped: false, tiedPlayers: tiedIds };
  }

  if (eliminatedId) {
    const player = room.players.find(p => p.userId.toString() === eliminatedId);
    if (player) {
      player.alive = false;
      room.gameHistory.push(`Day ${room.dayCount}: ${player.username} was voted out and eliminated.`);
      return { eliminatedPlayer: player, isTie: false, skipped: false };
    }
  }

  room.gameHistory.push(`Day ${room.dayCount}: No votes were cast. No one was eliminated.`);
  return { eliminatedPlayer: null, isTie: false, skipped: false };
};

/**
 * Checks if a game-ending win condition has been met
 */
export const checkWinCondition = (room) => {
  const alive = room.players.filter(p => p.alive);
  const mafiaCount = alive.filter(p => p.role === 'Mafia').length;
  const townCount = alive.length - mafiaCount;

  if (mafiaCount === 0) {
    return 'Villagers'; // Town wins
  }

  if (mafiaCount >= townCount) {
    return 'Mafia'; // Mafia wins
  }

  return null; // Game continues
};

/**
 * Save game history to database and update user stats & achievements
 */
export const saveGameResults = async (room, winner) => {
  try {
    // 1. Determine MVP (randomly select from survivors on the winning team, or just standard winner participant)
    const winningTeam = winner === 'Mafia' ? 'Mafia' : ['Villager', 'Doctor', 'Detective'];
    const candidates = room.players.filter(p => {
      const isWinner = Array.isArray(winningTeam) 
        ? winningTeam.includes(p.role) 
        : p.role === winningTeam;
      return isWinner;
    });

    let mvpPlayer = null;
    if (candidates.length > 0) {
      // Prefer alive players, then fallback to any winner
      const survivors = candidates.filter(p => p.alive);
      const mvpCandidate = survivors.length > 0 
        ? survivors[Math.floor(Math.random() * survivors.length)]
        : candidates[Math.floor(Math.random() * candidates.length)];
      
      mvpPlayer = mvpCandidate.userId;
    }

    // 2. Prepare database payload
    const gamePlayers = room.players.map(p => ({
      user: p.userId,
      username: p.username,
      avatar: p.avatar,
      role: p.role,
      survived: p.alive,
      isMvp: mvpPlayer && p.userId.toString() === mvpPlayer.toString()
    }));

    const newGame = await Game.create({
      roomCode: room.roomCode,
      gameHistory: room.gameHistory,
      winner,
      duration: Math.round((Date.now() - room.createdAt) / 1000), // duration in seconds
      players: gamePlayers
    });

    // 3. Update individual user profiles in MongoDB
    for (const player of room.players) {
      const user = await User.findById(player.userId);
      if (!user) continue;

      user.gamesPlayed += 1;
      
      const isWinner = Array.isArray(winningTeam) 
        ? winningTeam.includes(player.role) 
        : player.role === winningTeam;

      if (isWinner) {
        user.wins += 1;
      } else {
        user.losses += 1;
      }

      if (mvpPlayer && player.userId.toString() === mvpPlayer.toString()) {
        user.mvpAwards += 1;
      }

      // Re-trigger pre-save hooks to compute win rate and Rank
      await user.save();

      // Check Achievements
      const currentAchievements = [...user.achievements];
      const newAchievements = [];

      // Achievement: First Win
      if (user.wins === 1 && !currentAchievements.includes('🏆 First Win')) {
        newAchievements.push('🏆 First Win');
      }

      // Achievement: 10 Wins
      if (user.wins >= 10 && !currentAchievements.includes('🏆 10 Wins')) {
        newAchievements.push('🏆 10 Wins');
      }

      // Achievement: Survivor
      if (isWinner && player.alive && !currentAchievements.includes('🏆 Survivor')) {
        newAchievements.push('🏆 Survivor');
      }

      // Achievement: Mafia Master
      if (player.role === 'Mafia' && isWinner) {
        const mafiaWinsCount = await Game.countDocuments({
          winner: 'Mafia',
          'players': {
            $elemMatch: {
              user: player.userId,
              role: 'Mafia'
            }
          }
        });
        if (mafiaWinsCount >= 5 && !currentAchievements.includes('🏆 Mafia Master')) {
          newAchievements.push('🏆 Mafia Master');
        }
      }

      // Achievement: Detective Genius
      if (player.role === 'Detective' && isWinner) {
        const detWinsCount = await Game.countDocuments({
          winner: 'Villagers',
          'players': {
            $elemMatch: {
              user: player.userId,
              role: 'Detective'
            }
          }
        });
        if (detWinsCount >= 5 && !currentAchievements.includes('🏆 Detective Genius')) {
          newAchievements.push('🏆 Detective Genius');
        }
      }

      if (newAchievements.length > 0) {
        user.achievements.push(...newAchievements);
        await user.save();
      }
    }

    // Update Room status to finished in database if registered
    await Room.updateOne({ roomCode: room.roomCode }, { status: 'finished' });
    
    return newGame;
  } catch (error) {
    console.error('Save game results error:', error);
  }
};
