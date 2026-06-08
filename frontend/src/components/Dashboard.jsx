import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useGame } from '../context/GameContext';
import FriendWidget from './FriendWidget';
import RoomList from './RoomList';
import ReplayViewer from './ReplayViewer';
import { 
  Award, Trophy, Star, History, Users, 
  Gamepad2, Plus, Sparkles, LogOut, LayoutGrid, ListFilter 
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const { createRoom } = useGame();

  const [history, setHistory] = useState([]);
  const [selectedGameReplay, setSelectedGameReplay] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Room Creation local state
  const [roomName, setRoomName] = useState(`${user?.username}'s Hideout`);
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [isPrivate, setIsPrivate] = useState(false);
  const [password, setPassword] = useState('');
  const [numMafia, setNumMafia] = useState(2);
  const [timerDuration, setTimerDuration] = useState(60);

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await axios.get('/users/history');
      setHistory(res.data);
    } catch (err) {
      console.error('Error fetching history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleCreateRoomSubmit = (e) => {
    e.preventDefault();
    createRoom({
      roomName,
      maxPlayers,
      isPrivate,
      password,
      numMafia,
      timerDuration
    });
    setShowCreateModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 text-left flex flex-col gap-6">
      
      {/* Welcome Banner */}
      <div className="glass-panel p-6 border border-[rgba(255,255,255,0.06)] bg-gradient-to-r from-rose-500/10 via-purple-600/5 to-transparent flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-100 flex items-center gap-2">
            Welcome back, <span className="bg-gradient-to-r from-rose-400 to-purple-500 bg-clip-text text-transparent">{user?.username}</span>!
          </h1>
          <p className="text-xs text-slate-400 mt-1">Ready to find the Mafia, or will you eliminate the villagers tonight?</p>
        </div>

        <button
          onClick={() => {
            setRoomName(`${user?.username}'s Hideout`);
            setShowCreateModal(true);
          }}
          className="flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl bg-gradient-to-r from-rose-500 to-purple-600 hover:brightness-110 shadow-lg shadow-rose-500/20 text-white font-extrabold text-xs cursor-pointer transition-transform hover:scale-[1.02]"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> CREATE ROOM
        </button>
      </div>

      {/* Main split panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN (1 Span): Profile summary, achievements & history */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          
          {/* User profile details Card */}
          <div className="glass-panel p-5 border border-[rgba(255,255,255,0.06)] bg-slate-900/10 text-center relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-rose-500/5 rounded-full blur-2xl pointer-events-none" />
            
            <img 
              src={user?.avatar} 
              alt={user?.username} 
              className="w-16 h-16 rounded-full mx-auto bg-slate-800 border-2 border-slate-700 shadow-lg"
            />
            
            <h2 className="text-lg font-bold text-slate-200 mt-3">{user?.username}</h2>
            <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 inline-block mt-1 tracking-wider">
              {user?.rank || 'Bronze'} Tier
            </span>

            {/* Quick stats numbers grid */}
            <div className="grid grid-cols-3 gap-2 border-t border-slate-900 mt-5 pt-4 text-xs font-semibold text-slate-400">
              <div className="flex flex-col">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Games</span>
                <span className="text-slate-200 text-sm font-bold mt-0.5">{user?.gamesPlayed || 0}</span>
              </div>
              <div className="flex flex-col border-x border-slate-900/60">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Wins</span>
                <span className="text-emerald-400 text-sm font-bold mt-0.5">{user?.wins || 0}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-slate-500 text-[10px] uppercase font-bold tracking-wider">Win Rate</span>
                <span className="text-slate-200 text-sm font-bold mt-0.5">{user?.winRate || 0}%</span>
              </div>
            </div>
          </div>

          {/* Achievements badge list */}
          <div className="glass-panel p-5 border border-[rgba(255,255,255,0.06)] bg-slate-900/10">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-2 mb-3 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-amber-500" />
              Achievements ({user?.achievements?.length || 0})
            </h3>
            
            <div className="flex flex-wrap gap-2">
              {user?.achievements && user.achievements.length > 0 ? (
                user.achievements.map((ach, i) => (
                  <span 
                    key={i}
                    className="text-[9px] font-extrabold uppercase px-2.5 py-1 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 shadow-sm flex items-center gap-1.5"
                  >
                    <Star className="w-3 h-3 fill-amber-400" /> {ach.replace('🏆 ', '')}
                  </span>
                ))
              ) : (
                <div className="text-[10px] text-slate-600 py-3 text-center w-full font-medium">
                  Win games to unlock unique achievements!
                </div>
              )}
            </div>
          </div>

          {/* Match History feed */}
          <div className="glass-panel p-5 border border-[rgba(255,255,255,0.06)] bg-slate-900/10 flex-1 flex flex-col min-h-[220px]">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-2 mb-3 flex items-center gap-1.5">
              <History className="w-4 h-4 text-rose-500" />
              Match History
            </h3>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs font-semibold">
              {historyLoading ? (
                <div className="text-center py-12 text-slate-600">Loading history...</div>
              ) : history.length === 0 ? (
                <div className="text-center py-16 text-slate-600 font-medium">
                  No games recorded yet.
                </div>
              ) : (
                history.map(game => {
                  const me = game.players.find(p => p.user.toString() === user?._id?.toString());
                  const meWon = (me?.role === 'Mafia' && game.winner === 'Mafia') || 
                               (me?.role !== 'Mafia' && game.winner === 'Villagers');

                  return (
                    <div 
                      key={game._id}
                      onClick={() => setSelectedGameReplay(game)}
                      className="p-2.5 rounded-xl bg-slate-900/40 border border-slate-900/60 flex items-center justify-between hover:bg-slate-900/80 hover:border-slate-800 transition-all cursor-pointer"
                    >
                      <div className="text-left">
                        <span className="font-mono text-[10px] font-bold text-slate-500 tracking-wider">ROOM: {game.roomCode}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.2 rounded border ${
                            me?.role === 'Mafia' ? 'role-mafia' :
                            me?.role === 'Doctor' ? 'role-doctor' :
                            me?.role === 'Detective' ? 'role-detective' : 'role-villager'
                          }`}>
                            {me?.role}
                          </span>
                          {me?.isMvp && <span className="text-[9px]" title="MVP Player">👑 MVP</span>}
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <span className={`text-[10px] font-extrabold uppercase ${
                          meWon ? 'text-emerald-400' : 'text-rose-500'
                        }`}>
                          {meWon ? 'Victory' : 'Defeat'}
                        </span>
                        <span className="text-[8px] text-slate-500 block font-bold mt-0.5">
                          {new Date(game.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN (2 Spans): RoomList and FriendWidget side-by-side */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-6 min-h-0">
          
          {/* Lobbies exploration list (Spans 2 cols in nested grid) */}
          <div className="md:col-span-2 glass-panel p-5 border border-[rgba(255,255,255,0.06)] bg-slate-900/10 flex flex-col h-[600px] lg:h-auto">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-3 mb-4 flex items-center gap-1.5">
              <Gamepad2 className="w-4.5 h-4.5 text-rose-500" />
              Active Game Lobbies
            </h3>
            
            <div className="flex-1 min-h-0">
              <RoomList />
            </div>
          </div>

          {/* Friends list (Spans 1 col in nested grid) */}
          <div className="md:col-span-1">
            <FriendWidget />
          </div>

        </div>

      </div>

      {/* CREATE ROOM DIALOG MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="glass-panel-heavy p-6 max-w-md w-full border border-slate-800 text-left">
            <div className="flex items-center gap-2 border-b border-slate-900 pb-3">
              <div className="w-8 h-8 rounded-lg bg-rose-500/10 border border-rose-500/25 flex items-center justify-center">
                <Plus className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-200">Create New Room</h3>
                <p className="text-[10px] text-slate-500">Configure settings for your multiplayer lobby.</p>
              </div>
            </div>

            <form onSubmit={handleCreateRoomSubmit} className="mt-4 space-y-4">
              
              {/* Room Name */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Room Name</label>
                <input
                  type="text"
                  required
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full px-3 py-2 text-sm glass-input font-medium"
                />
              </div>

              {/* Slider grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Max Players ({maxPlayers})</label>
                  <input
                    type="range"
                    min={4}
                    max={16}
                    value={maxPlayers}
                    onChange={(e) => setMaxPlayers(parseInt(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Mafia Count ({numMafia})</label>
                  <input
                    type="range"
                    min={1}
                    max={Math.max(1, Math.floor(maxPlayers / 2) - 1)}
                    value={numMafia}
                    onChange={(e) => setNumMafia(parseInt(e.target.value))}
                    className="w-full accent-rose-500"
                  />
                </div>
              </div>

              {/* Phase Timer */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Phase Timer Duration</label>
                <select
                  value={timerDuration}
                  onChange={(e) => setTimerDuration(parseInt(e.target.value))}
                  className="w-full px-3 py-2 text-xs glass-input font-semibold bg-slate-950"
                >
                  <option value={30}>30 Seconds (Fast)</option>
                  <option value={60}>60 Seconds (Normal)</option>
                  <option value={90}>90 Seconds (Strategic)</option>
                  <option value={120}>120 Seconds (Casual)</option>
                </select>
              </div>

              {/* Private Checkbox */}
              <div className="flex items-center justify-between border-t border-slate-900 pt-3.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Private Room</span>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="w-4 h-4 accent-rose-500 rounded border-slate-800 bg-slate-950 cursor-pointer"
                />
              </div>

              {/* Private Password input */}
              {isPrivate && (
                <div className="animate-fadeIn">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Lobby Password</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-xs glass-input font-mono tracking-wider"
                  />
                </div>
              )}

              {/* Modal Buttons */}
              <div className="flex gap-2 justify-end border-t border-slate-900 pt-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4.5 py-2 rounded-xl text-xs font-semibold bg-slate-950 border border-slate-850 hover:bg-slate-900 text-slate-400 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4.5 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-rose-500 to-purple-600 hover:brightness-110 text-white cursor-pointer shadow-lg"
                >
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPLAY VIEWER MODAL */}
      {selectedGameReplay && (
        <ReplayViewer 
          game={selectedGameReplay}
          onClose={() => setSelectedGameReplay(null)}
        />
      )}

    </div>
  );
};

export default Dashboard;
