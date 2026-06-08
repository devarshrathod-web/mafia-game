import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Shield, ShieldAlert, Ban, Check, Trash2, ArrowLeft, Users, Trophy, Play } from 'lucide-react';

const AdminPanel = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchUser, setSearchUser] = useState('');
  
  // Guard access
  useEffect(() => {
    if (!user || !user.isAdmin) {
      navigate('/');
    }
  }, [user, navigate]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const statsRes = await axios.get('/admin/stats');
      const usersRes = await axios.get('/admin/users');
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (err) {
      console.error('Error loading admin dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.isAdmin) {
      loadAdminData();
    }
  }, [user]);

  const handleBanToggle = async (userId, isCurrentlyBanned) => {
    if (!window.confirm(`Are you sure you want to ${isCurrentlyBanned ? 'unban' : 'ban'} this user?`)) return;
    try {
      const endpoint = isCurrentlyBanned ? `/admin/users/${userId}/unban` : `/admin/users/${userId}/ban`;
      await axios.post(endpoint);
      loadAdminData(); // refresh
    } catch (err) {
      alert(err.response?.data?.message || 'Action failed.');
    }
  };

  const handleDeleteRoom = async (roomCode) => {
    if (!window.confirm(`Are you sure you want to delete room ${roomCode}?`)) return;
    try {
      await axios.delete(`/admin/rooms/${roomCode}`);
      loadAdminData(); // refresh
    } catch (err) {
      alert('Delete failed.');
    }
  };

  if (!user || !user.isAdmin) {
    return <div className="text-center py-20 text-slate-500">Redirecting...</div>;
  }

  // Filter users
  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(searchUser.toLowerCase()) ||
    u.email.toLowerCase().includes(searchUser.toLowerCase())
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 text-left flex flex-col gap-6">
      
      {/* Header */}
      <div className="flex items-center gap-4 border-b border-slate-800 pb-4">
        <button 
          onClick={() => navigate('/')}
          className="p-2 rounded-lg bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2">
            <Shield className="w-5 h-5 text-rose-500" />
            Admin Dashboard
          </h2>
          <p className="text-xs text-slate-500">Monitor games, moderate accounts, and review game telemetry.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20">
          <div className="w-8 h-8 rounded-full border-2 border-slate-600 border-t-rose-500 animate-spin mx-auto mb-3" />
          <p className="text-sm text-slate-500">Synchronizing system telemetry...</p>
        </div>
      ) : (
        <>
          {/* STATS TILES GRID */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            
            <div className="glass-panel p-4 border border-[rgba(255,255,255,0.04)] bg-slate-900/10">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Accounts</span>
              <span className="text-2xl font-bold text-slate-200 block mt-1">{stats?.totalUsers}</span>
              <span className="text-[9px] text-rose-400 mt-1 block">Banned: {stats?.bannedUsers}</span>
            </div>

            <div className="glass-panel p-4 border border-[rgba(255,255,255,0.04)] bg-slate-900/10">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Completed Matches</span>
              <span className="text-2xl font-bold text-slate-200 block mt-1">{stats?.totalGamesFinished}</span>
            </div>

            <div className="glass-panel p-4 border border-[rgba(255,255,255,0.04)] bg-slate-900/10">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Active Lobbies</span>
              <span className="text-2xl font-bold text-emerald-400 block mt-1">{stats?.activeWaitingRooms}</span>
            </div>

            <div className="glass-panel p-4 border border-[rgba(255,255,255,0.04)] bg-slate-900/10">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ongoing Matches</span>
              <span className="text-2xl font-bold text-purple-400 block mt-1">{stats?.activeOngoingGames}</span>
            </div>

          </div>

          {/* LOWER LAYOUT: Split sections */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* COLUMN 1 & 2: User Moderation Table (Col span 2) */}
            <div className="lg:col-span-2 glass-panel p-5 border border-[rgba(255,255,255,0.06)] flex flex-col h-[520px]">
              
              <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4 gap-2">
                <h3 className="text-sm font-bold text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                  <Users className="w-4 h-4 text-rose-500" />
                  Account Moderation
                </h3>
                
                {/* Search */}
                <input
                  type="text"
                  placeholder="Filter by name/email..."
                  value={searchUser}
                  onChange={(e) => setSearchUser(e.target.value)}
                  className="px-2.5 py-1 text-xs glass-input w-44"
                />
              </div>

              {/* Table */}
              <div className="flex-1 overflow-y-auto pr-1">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="text-[9px] font-bold text-slate-500 uppercase border-b border-slate-900/60 text-left">
                      <th className="py-2 pl-2">User</th>
                      <th className="py-2">Email</th>
                      <th className="py-2 text-center">Played/Wins</th>
                      <th className="py-2 text-center">Status</th>
                      <th className="py-2 text-right pr-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/30 text-xs">
                    {filteredUsers.map(u => (
                      <tr key={u._id} className="hover:bg-slate-900/20">
                        <td className="py-3 pl-2">
                          <div className="flex items-center gap-2">
                            <img src={u.avatar} className="w-7 h-7 rounded-full bg-slate-800" />
                            <div className="flex flex-col text-left">
                              <span className="font-bold text-slate-200">{u.username}</span>
                              <span className="text-[8px] text-slate-500 font-semibold">{u.rank || 'Bronze'}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 text-slate-400 font-medium truncate max-w-[120px]">{u.email}</td>
                        <td className="py-3 text-center text-slate-300 font-semibold">{u.gamesPlayed} / {u.wins}</td>
                        <td className="py-3 text-center">
                          {u.isBanned ? (
                            <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[9px] font-bold uppercase">Banned</span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[9px] font-bold uppercase">Active</span>
                          )}
                        </td>
                        <td className="py-3 text-right pr-2">
                          {!u.isAdmin && (
                            <button
                              onClick={() => handleBanToggle(u._id, u.isBanned)}
                              className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                                u.isBanned 
                                  ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950' 
                                  : 'bg-rose-500/10 border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white'
                              }`}
                              title={u.isBanned ? 'Unban Account' : 'Ban Account'}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>

            {/* COLUMN 3: Active Ongoing Games list */}
            <div className="lg:col-span-1 glass-panel p-5 border border-[rgba(255,255,255,0.06)] flex flex-col h-[520px]">
              
              <h3 className="text-sm font-bold text-slate-300 border-b border-slate-900 pb-3 mb-4 uppercase tracking-wider flex items-center gap-1.5">
                <Play className="w-4 h-4 text-purple-400" />
                Active Lobbies
              </h3>

              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {stats?.activeGames && stats.activeGames.length > 0 ? (
                  stats.activeGames.map(g => (
                    <div key={g.roomCode} className="p-3 rounded-xl bg-slate-900/30 border border-slate-900/60 flex items-center justify-between">
                      <div className="text-left">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-slate-200">{g.roomCode}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[8px] border font-bold uppercase ${
                            g.phase === 'lobby' ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                          }`}>
                            {g.phase}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 font-semibold mt-1">Name: {g.roomName}</p>
                        <span className="text-[9px] text-slate-500 font-bold block mt-1">Players: {g.playersCount} | Surviving: {g.aliveCount}</span>
                      </div>
                      
                      <button
                        onClick={() => handleDeleteRoom(g.roomCode)}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 border border-rose-500/20 hover:text-white text-rose-400 transition-all cursor-pointer"
                        title="Force Close Lobby"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-24 text-slate-500">
                    <ShieldAlert className="w-8 h-8 mx-auto stroke-1 mb-2" />
                    <p className="text-xs">No active lobbies running on server.</p>
                  </div>
                )}
              </div>

            </div>

          </div>
        </>
      )}

    </div>
  );
};

export default AdminPanel;
