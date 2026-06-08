import React, { createContext, useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

const GameContext = createContext(null);

export const GameProvider = ({ children }) => {
  const { socket, connected } = useSocket();
  const { user } = useAuth();
  const navigate = useNavigate();

  // State definitions matching backend game schema
  const [roomCode, setRoomCode] = useState('');
  const [phase, setPhase] = useState('lobby'); // lobby, role-assignment, night, day-discussion, voting, game-over
  const [dayCount, setDayCount] = useState(0);
  const [timer, setTimer] = useState(0);
  const [players, setPlayers] = useState([]);
  const [host, setHost] = useState('');
  const [settings, setSettings] = useState({
    roomName: '',
    maxPlayers: 10,
    isPrivate: false,
    password: '',
    numMafia: 2,
    timerDuration: 60
  });
  const [status, setStatus] = useState('waiting'); // waiting, playing, finished
  const [myRole, setMyRole] = useState(null);
  const [myAlive, setMyAlive] = useState(true);
  const [actionsLeft, setActionsLeft] = useState(false);
  const [nightResults, setNightResults] = useState({ killed: [], saved: [] });
  const [gameHistory, setGameHistory] = useState([]);
  
  // Real-time states
  const [chats, setChats] = useState([]);
  const [detectiveResult, setDetectiveResult] = useState(null);
  const [votes, setVotes] = useState({}); // voterId -> votedId
  const [mafiaTargets, setMafiaTargets] = useState({}); // mafiaUserId -> targetUserId
  const [errorMsg, setErrorMsg] = useState('');
  const [announcements, setAnnouncements] = useState([]);

  // Clear state on leaving
  const resetGameState = () => {
    setRoomCode('');
    setPhase('lobby');
    setDayCount(0);
    setTimer(0);
    setPlayers([]);
    setHost('');
    setMyRole(null);
    setMyAlive(true);
    setActionsLeft(false);
    setNightResults({ killed: [], saved: [] });
    setGameHistory([]);
    setChats([]);
    setDetectiveResult(null);
    setVotes({});
    setMafiaTargets({});
    setAnnouncements([]);
    setErrorMsg('');
  };

  // Sync state from server update payloads
  const syncState = (statePayload) => {
    setRoomCode(statePayload.roomCode);
    setPhase(statePayload.phase);
    setDayCount(statePayload.dayCount);
    setTimer(statePayload.timer);
    setPlayers(statePayload.players);
    setHost(statePayload.host);
    setSettings(statePayload.settings);
    setStatus(statePayload.status);
    setMyRole(statePayload.myRole);
    setMyAlive(statePayload.myAlive);
    setActionsLeft(statePayload.actionsLeft);
    setNightResults(statePayload.nightResults);
    setGameHistory(statePayload.gameHistory || []);
    
    // Clear ephemeral states on phase shifts
    if (statePayload.phase !== 'voting') {
      setVotes({});
    }
    if (statePayload.phase !== 'night') {
      setMafiaTargets({});
      setDetectiveResult(null);
    }
  };

  useEffect(() => {
    if (!socket) {
      resetGameState();
      return;
    }

    // Server acknowledges room creation
    socket.on('room-created', (statePayload) => {
      syncState(statePayload);
      setErrorMsg('');
      navigate(`/room/${statePayload.roomCode}`);
    });

    // Server synchronizes game states
    socket.on('room-state-update', (statePayload) => {
      syncState(statePayload);
    });

    // Handle reconnect state restoration
    socket.on('reconnect-sync', (statePayload) => {
      syncState(statePayload);
      setErrorMsg('');
      navigate(`/room/${statePayload.roomCode}`);
    });

    socket.on('spectate-sync', (statePayload) => {
      syncState(statePayload);
      setErrorMsg('');
      navigate(`/room/${statePayload.roomCode}`);
    });

    // Timer updates
    socket.on('timer-tick', (timeLeft) => {
      setTimer(timeLeft);
    });

    // Active voting public state update
    socket.on('vote-cast', ({ voterId, votedId }) => {
      setVotes(prev => ({ ...prev, [voterId]: votedId }));
    });

    // Active Mafia action syncing
    socket.on('mafia-target-selected', ({ mafiaUserId, targetUserId }) => {
      setMafiaTargets(prev => ({ ...prev, [mafiaUserId]: targetUserId }));
    });

    // Chat Message received
    socket.on('chat-message', (msg) => {
      setChats(prev => [...prev, msg]);
    });

    // Detective inspection result
    socket.on('detective-result', ({ targetUsername, isMafia }) => {
      setDetectiveResult({ targetUsername, isMafia });
    });

    // General game announcement alerts
    socket.on('announcement', (ann) => {
      setAnnouncements(prev => [...prev, ann]);
      // Remove after 8 seconds
      setTimeout(() => {
        setAnnouncements(prev => prev.filter(item => item !== ann));
      }, 8000);
    });

    // Error messages from backend actions
    socket.on('error', (err) => {
      setErrorMsg(err.message || 'An error occurred.');
      setTimeout(() => setErrorMsg(''), 5000);
    });

    // Kicked from room
    socket.on('kicked', () => {
      resetGameState();
      setErrorMsg('You have been kicked from the room.');
      navigate('/');
      setTimeout(() => setErrorMsg(''), 5000);
    });

    // Left room success
    socket.on('left-room-success', () => {
      resetGameState();
      navigate('/');
    });

    return () => {
      socket.off('room-created');
      socket.off('room-state-update');
      socket.off('reconnect-sync');
      socket.off('spectate-sync');
      socket.off('timer-tick');
      socket.off('vote-cast');
      socket.off('mafia-target-selected');
      socket.off('chat-message');
      socket.off('detective-result');
      socket.off('announcement');
      socket.off('error');
      socket.off('kicked');
      socket.off('left-room-success');
    };
  }, [socket, navigate]);

  // Game actions wrappers emitting socket commands
  const createRoom = (roomSettings) => {
    if (socket) socket.emit('create-room', roomSettings);
  };

  const joinRoom = (code, password = '') => {
    if (socket) socket.emit('join-room', { roomCode: code, password });
  };

  const leaveRoom = () => {
    if (socket) socket.emit('leave-room');
  };

  const toggleReady = (isReady) => {
    if (socket) socket.emit('player-ready', { isReady });
  };

  const startGame = () => {
    if (socket) socket.emit('start-game');
  };

  const submitNightAction = (targetUserId) => {
    if (socket) {
      socket.emit('night-action', { targetUserId });
      setActionsLeft(false); // Disable UI choice until next cycle
    }
  };

  const submitVote = (votedUserId) => {
    if (socket) socket.emit('vote-player', { votedUserId });
  };

  const sendChatMessage = (text) => {
    if (socket && text.trim()) {
      socket.emit('chat-message', { text });
    }
  };

  const updateSettings = (newSettings) => {
    if (socket) socket.emit('change-settings', newSettings);
  };

  const kickPlayer = (kickUserId) => {
    if (socket) socket.emit('kick-player', { kickUserId });
  };

  return (
    <GameContext.Provider value={{
      roomCode,
      phase,
      dayCount,
      timer,
      players,
      host,
      settings,
      status,
      myRole,
      myAlive,
      actionsLeft,
      nightResults,
      gameHistory,
      chats,
      detectiveResult,
      votes,
      mafiaTargets,
      errorMsg,
      announcements,
      createRoom,
      joinRoom,
      leaveRoom,
      toggleReady,
      startGame,
      submitNightAction,
      submitVote,
      sendChatMessage,
      updateSettings,
      kickPlayer,
      resetGameState
    }}>
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
