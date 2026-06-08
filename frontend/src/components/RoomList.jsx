import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useGame } from '../context/GameContext';
import { Search, Lock, Unlock, RefreshCw, LogIn, Users } from 'lucide-react';

const RoomList = () => {
  const { joinRoom } = useGame();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchCode, setSearchCode] = useState('');
  const [passwordPrompt, setPasswordPrompt] = useState(null); // room data if prompt open
  const [passwordInput, setPasswordInput] = useState('');

  const fetchRooms = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/rooms');
      setRooms(res.data);
    } catch (err) {
      console.error('Error fetching rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  const handleJoinClick = (room) => {
    if (room.settings.isPrivate) {
      setPasswordPrompt(room);
      setPasswordInput('');
    } else {
      joinRoom(room.roomCode);
    }
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passwordPrompt) {
      joinRoom(passwordPrompt.roomCode, passwordInput);
      setPasswordPrompt(null);
    }
  };

  const filteredRooms = rooms.filter(room => 
    room.roomCode.toLowerCase().includes(searchCode.toLowerCase()) ||
    room.settings.roomName.toLowerCase().includes(searchCode.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-4 w-full h-full text-left">
      
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search by Room Code or Name..."
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm glass-input"
          />
        </div>

        <div className="flex gap-2 w-full sm:w-auto">
          {/* Direct Code Join Form */}
          <form 
            onSubmit={(e) => {
              e.preventDefault();
              if (searchCode.trim().length === 6) {
                joinRoom(searchCode.trim().toUpperCase());
              }
            }}
            className="flex gap-2 flex-1 sm:flex-initial"
          >
            <input 
              type="text" 
              placeholder="JOIN CODE"
              maxLength={6}
              value={searchCode.length === 6 ? searchCode.toUpperCase() : ''}
              onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
              className="w-24 text-center tracking-widest uppercase font-mono font-bold py-2 text-sm glass-input bg-slate-900/50"
            />
            <button
              type="submit"
              disabled={searchCode.length !== 6}
              className="px-3.5 py-2 rounded-lg bg-rose-500/15 text-rose-400 border border-rose-500/20 hover:bg-rose-500 hover:text-white disabled:opacity-40 disabled:hover:bg-rose-500/15 disabled:hover:text-rose-400 transition-all font-semibold text-sm cursor-pointer"
            >
              Quick Join
            </button>
          </form>

          <button
            onClick={fetchRooms}
            disabled={loading}
            className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Lobbies Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        {loading && rooms.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-slate-600 border-t-rose-500 animate-spin mx-auto mb-3" />
            <p className="text-sm text-slate-500">Scanning for active game lobbies...</p>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-24 glass-panel border border-dashed border-slate-800 bg-slate-950/20">
            <Users className="w-12 h-12 mx-auto stroke-1 text-slate-600 mb-3" />
            <p className="text-sm font-semibold text-slate-400">No rooms active</p>
            <p className="text-xs text-slate-500 mt-1">Create your own room and invite your friends!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pb-4">
            {filteredRooms.map(room => (
              <div 
                key={room.roomCode}
                className="glass-panel p-4 flex flex-col justify-between hover:border-slate-700/80 hover:shadow-[0_8px_30px_rgb(0,0,0,0.4)] hover:-translate-y-0.5 transition-all duration-300"
              >
                <div>
                  <div className="flex justify-between items-start gap-2">
                    <span className="font-mono text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded font-bold tracking-wider uppercase">
                      {room.roomCode}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {room.players.length} / {room.settings.maxPlayers}
                    </span>
                  </div>
                  
                  <h3 className="text-base font-bold text-slate-200 mt-2 tracking-wide truncate">
                    {room.settings.roomName}
                  </h3>
                  
                  <p className="text-xs text-slate-400 mt-1">
                    Host: <span className="text-slate-300 font-semibold">{room.host?.username || 'Unknown'}</span>
                  </p>
                  
                  <div className="flex flex-wrap gap-2 mt-4 text-[10px] font-semibold text-slate-400">
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800/80">
                      ⏱️ {room.settings.timerDuration}s Phase
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800/80">
                      👤 {room.settings.numMafia} Mafia
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-900 mt-4 pt-3.5">
                  <span className="text-[10px] text-slate-500 flex items-center gap-1 font-semibold">
                    {room.settings.isPrivate ? (
                      <>
                        <Lock className="w-3 h-3 text-rose-500" /> Private Room
                      </>
                    ) : (
                      <>
                        <Unlock className="w-3 h-3 text-emerald-500" /> Public Room
                      </>
                    )}
                  </span>
                  
                  <button
                    onClick={() => handleJoinClick(room)}
                    className="flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-rose-500 to-purple-600 hover:brightness-110 transition-all text-white shadow-md cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" /> Join Room
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Password Dialog Modal */}
      {passwordPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass-panel-heavy p-6 max-w-sm w-full border border-slate-800">
            <h3 className="text-lg font-bold text-slate-200 flex items-center gap-2">
              <Lock className="w-5 h-5 text-rose-500" /> Enter Room Password
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              "{(passwordPrompt.settings.roomName)}" is a private room.
            </p>
            
            <form onSubmit={handlePasswordSubmit} className="mt-4 space-y-4">
              <input
                type="password"
                placeholder="Password"
                required
                value={passwordInput}
                onChange={(e) => setPasswordInput(e.target.value)}
                className="w-full px-3 py-2 text-sm glass-input text-center tracking-widest font-mono"
                autoFocus
              />
              
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setPasswordPrompt(null)}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-500 hover:bg-rose-600 text-white cursor-pointer"
                >
                  Submit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default RoomList;
