import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useGame } from './context/GameContext';
import { useSocket } from './context/SocketContext';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import Dashboard from './components/Dashboard';
import WaitingLobby from './components/GameRoom/WaitingLobby';
import GameArena from './components/GameRoom/GameArena';
import AdminPanel from './components/AdminPanel';
import { Gamepad2, X, Check } from 'lucide-react';

const App = () => {
  const { user, loading } = useAuth();
  const { roomCode, status, joinRoom } = useGame();
  const { socket } = useSocket();
  const navigate = useNavigate();

  // Invite notification state
  const [invite, setInvite] = useState(null); // { hostName, roomCode }

  useEffect(() => {
    if (!socket) return;

    // Listen for incoming match invites
    socket.on('game-invite', (data) => {
      setInvite(data);
      // Automatically hide after 15 seconds
      setTimeout(() => {
        setInvite(null);
      }, 15000);
    });

    return () => {
      socket.off('game-invite');
    };
  }, [socket]);

  const handleAcceptInvite = () => {
    if (invite) {
      joinRoom(invite.roomCode);
      setInvite(null);
    }
  };

  const handleDeclineInvite = () => {
    setInvite(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-slate-400">
        <div className="text-center">
          <div className="w-8 h-8 rounded-full border-2 border-slate-700 border-t-rose-500 animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Awakening MafiaVerse...</p>
        </div>
      </div>
    );
  }

  // Auth Guards
  const ProtectedRoute = ({ children }) => {
    return user ? children : <Navigate to="/login" replace />;
  };

  const AnonymousRoute = ({ children }) => {
    return !user ? children : <Navigate to="/" replace />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 select-none">
      
      {/* Navbar visible only if user is logged in */}
      {user && <Navbar />}

      {/* Main Pages Router */}
      <main className="flex-1 w-full relative">
        <Routes>
          <Route path="/login" element={<AnonymousRoute><Login /></AnonymousRoute>} />
          <Route path="/register" element={<AnonymousRoute><Register /></AnonymousRoute>} />
          
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><AdminPanel /></ProtectedRoute>} />
          
          <Route path="/room/:code" element={
            <ProtectedRoute>
              <RoomRouteWrapper />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        {/* Global Slide-In Game Invite Toast */}
        {invite && (
          <div className="fixed bottom-6 left-6 z-50 max-w-sm w-full bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl p-4 flex items-center gap-3.5 animate-fadeIn pulse-active-cyan">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center flex-shrink-0">
              <Gamepad2 className="w-5 h-5 text-cyan-400" />
            </div>
            
            <div className="flex-1 min-w-0 text-left">
              <h4 className="text-xs font-bold text-slate-200">Game Invite</h4>
              <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                <strong>{invite.hostName}</strong> invited you to Room <strong>{invite.roomCode}</strong>.
              </p>
            </div>

            <div className="flex gap-1">
              <button 
                onClick={handleAcceptInvite}
                className="p-1.5 rounded-lg bg-emerald-500 text-slate-950 hover:brightness-110 cursor-pointer"
                title="Accept Invite"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button 
                onClick={handleDeclineInvite}
                className="p-1.5 rounded-lg bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-400 cursor-pointer"
                title="Decline Invite"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      </main>

    </div>
  );
};

// Sub-component wrapper that reads game status in context to redirect wait-lobby vs active game arena
const RoomRouteWrapper = () => {
  const { roomCode, status, joinRoom } = useGame();
  const navigate = useNavigate();
  
  // Extract roomCode from URL pathname
  const urlPath = window.location.pathname;
  const urlRoomCode = urlPath.substring(urlPath.lastIndexOf('/') + 1);

  useEffect(() => {
    // If not in a room context, but roomCode exists in path URL: perform auto-join!
    if (!roomCode && urlRoomCode) {
      console.log(`Auto-joining room ${urlRoomCode} from URL path.`);
      joinRoom(urlRoomCode.toUpperCase());
    }
  }, [roomCode, urlRoomCode]);

  if (!roomCode) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center text-slate-500">
        <div className="text-center">
          <div className="w-7 h-7 rounded-full border-2 border-slate-800 border-t-rose-500 animate-spin mx-auto mb-2" />
          <p className="text-xs">Connecting to room channel...</p>
        </div>
      </div>
    );
  }

  if (status === 'playing') {
    return <GameArena />;
  }

  return <WaitingLobby />;
};

export default App;
