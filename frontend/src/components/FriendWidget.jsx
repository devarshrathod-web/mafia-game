import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useGame } from '../context/GameContext';
import { useSocket } from '../context/SocketContext';
import { Search, UserPlus, UserCheck, UserX, Send, Check, X, Users } from 'lucide-react';

const FriendWidget = () => {
  const { roomCode } = useGame();
  const { socket } = useSocket();
  const [activeTab, setActiveTab] = useState('friends'); // 'friends' | 'add'
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState([]);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null); // ID of user undergoing friend request actions

  const fetchFriendsData = async () => {
    try {
      const res = await axios.get('/users/friends');
      setFriends(res.data.friends || []);
      setRequests(res.data.friendRequests || []);
    } catch (err) {
      console.error('Error fetching friends:', err);
    }
  };

  useEffect(() => {
    fetchFriendsData();
    // Poll friends list every 15 seconds to update status/requests
    const interval = setInterval(fetchFriendsData, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    try {
      const res = await axios.get(`/users/search?query=${encodeURIComponent(searchQuery)}`);
      setSearchResults(res.data);
    } catch (err) {
      console.error('Error searching users:', err);
    } finally {
      setSearchLoading(false);
    }
  };

  const sendRequest = async (username, userId) => {
    setActionLoading(userId);
    try {
      await axios.post('/users/friends/request', { targetUsername: username });
      // Update local state or trigger refresh
      fetchFriendsData();
      // Clear result from list or mark sent
      setSearchResults(prev => prev.map(u => u._id === userId ? { ...u, requestSent: true } : u));
    } catch (err) {
      console.error('Error sending friend request:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const acceptRequest = async (requesterId) => {
    setActionLoading(requesterId);
    try {
      await axios.post('/users/friends/accept', { requesterId });
      fetchFriendsData();
    } catch (err) {
      console.error('Error accepting friend request:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const rejectRequest = async (targetId) => {
    setActionLoading(targetId);
    try {
      await axios.post('/users/friends/reject', { targetId });
      fetchFriendsData();
    } catch (err) {
      console.error('Error rejecting friend request:', err);
    } finally {
      setActionLoading(null);
    }
  };

  const inviteFriend = (friendId) => {
    if (socket && roomCode) {
      socket.emit('invite-friend', { friendId });
      alert(`Invitation sent to join room: ${roomCode}`);
    }
  };

  const receivedRequests = requests.filter(r => r.status === 'received');
  const sentRequests = requests.filter(r => r.status === 'sent');

  return (
    <div className="glass-panel flex flex-col h-[480px] w-full border border-[rgba(255,255,255,0.06)] overflow-hidden">
      
      {/* Tabs */}
      <div className="flex border-b border-slate-800 bg-slate-900/40">
        <button
          onClick={() => setActiveTab('friends')}
          className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'friends' 
              ? 'text-rose-400 bg-rose-500/5 border-b-2 border-rose-500' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/20'
          }`}
        >
          <Users className="w-4 h-4" />
          Friends ({friends.length})
        </button>
        <button
          onClick={() => setActiveTab('add')}
          className={`flex-1 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeTab === 'add' 
              ? 'text-rose-400 bg-rose-500/5 border-b-2 border-rose-500' 
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/20'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          Add / Requests {receivedRequests.length > 0 && (
            <span className="bg-rose-500 text-white text-[10px] w-4.5 h-4.5 rounded-full flex items-center justify-center animate-bounce">
              {receivedRequests.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Contents */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'friends' ? (
          <div className="space-y-3">
            {friends.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                <Users className="w-10 h-10 mx-auto stroke-1 mb-2 text-slate-600" />
                <p className="text-sm font-medium">No friends added yet</p>
                <p className="text-xs text-slate-600 mt-1">Go to Add tab to search for players!</p>
              </div>
            ) : (
              friends.map(friend => (
                <div key={friend._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/30 hover:bg-slate-900/60 border border-[rgba(255,255,255,0.03)] transition-all">
                  <div className="flex items-center gap-3">
                    <img 
                      src={friend.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${friend.username}`}
                      alt={friend.username}
                      className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700"
                    />
                    <div className="text-left">
                      <div className="text-sm font-semibold text-slate-200">{friend.username}</div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <span className="text-slate-500">Rank:</span> {friend.rank}
                      </div>
                    </div>
                  </div>
                  
                  {/* Action buttons */}
                  {roomCode ? (
                    <button
                      onClick={() => inviteFriend(friend._id)}
                      className="px-3 py-1 rounded-lg text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/20 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                    >
                      Invite
                    </button>
                  ) : (
                    <div className="text-[10px] text-slate-500 bg-slate-950/40 px-2 py-1 rounded border border-slate-800">
                      Offline
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-4">
            
            {/* Search Form */}
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by username..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm glass-input"
                />
              </div>
              <button 
                type="submit"
                className="px-4 py-2 bg-gradient-to-r from-rose-500 to-purple-600 rounded-lg text-sm font-semibold hover:shadow-[0_0_10px_rgba(244,63,94,0.2)] hover:brightness-110 transition-all cursor-pointer"
              >
                Find
              </button>
            </form>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="space-y-2 border-b border-slate-800 pb-4">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-left pl-1">Search Results</h4>
                {searchResults.map(result => (
                  <div key={result._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/50 border border-slate-800">
                    <div className="flex items-center gap-2">
                      <img 
                        src={result.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${result.username}`}
                        alt={result.username}
                        className="w-8 h-8 rounded-full bg-slate-800"
                      />
                      <div className="text-left">
                        <span className="text-sm font-semibold text-slate-200 block">{result.username}</span>
                        <span className="text-[10px] text-slate-400">Rank: {result.rank || 'Bronze'}</span>
                      </div>
                    </div>
                    {result.requestSent ? (
                      <span className="text-xs text-slate-500 flex items-center gap-1 font-semibold">
                        <Check className="w-3.5 h-3.5" /> Sent
                      </span>
                    ) : (
                      <button
                        onClick={() => sendRequest(result.username, result.id || result._id)}
                        disabled={actionLoading === result._id}
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                        title="Send Friend Request"
                      >
                        <UserPlus className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Pending Received Requests */}
            {receivedRequests.length > 0 && (
              <div className="space-y-2 border-b border-slate-800 pb-4">
                <h4 className="text-xs font-semibold text-rose-400 uppercase tracking-wider text-left pl-1">Incoming Requests</h4>
                {receivedRequests.map(req => (
                  <div key={req.user._id} className="flex items-center justify-between p-2.5 rounded-xl bg-rose-950/5 border border-rose-500/10">
                    <div className="flex items-center gap-2">
                      <img 
                        src={req.user.avatar} 
                        alt={req.user.username} 
                        className="w-8 h-8 rounded-full"
                      />
                      <div className="text-left">
                        <span className="text-sm font-semibold text-slate-200 block">{req.user.username}</span>
                        <span className="text-[10px] text-slate-400">Rank: {req.user.rank}</span>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => acceptRequest(req.user._id)}
                        disabled={actionLoading === req.user._id}
                        className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all cursor-pointer"
                        title="Accept Request"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => rejectRequest(req.user._id)}
                        disabled={actionLoading === req.user._id}
                        className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                        title="Decline Request"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pending Sent Requests */}
            {sentRequests.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider text-left pl-1">Sent Requests</h4>
                {sentRequests.map(req => (
                  <div key={req.user._id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900/20 border border-slate-900">
                    <div className="flex items-center gap-2">
                      <img 
                        src={req.user.avatar} 
                        alt={req.user.username} 
                        className="w-8 h-8 rounded-full opacity-60"
                      />
                      <div className="text-left">
                        <span className="text-sm font-semibold text-slate-400 block">{req.user.username}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => rejectRequest(req.user._id)}
                      disabled={actionLoading === req.user._id}
                      className="text-xs text-slate-500 hover:text-rose-400 font-semibold px-2 py-1 rounded hover:bg-rose-500/10 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Empty State Add tab */}
            {searchResults.length === 0 && receivedRequests.length === 0 && sentRequests.length === 0 && (
              <div className="text-center py-12 text-slate-500">
                <Search className="w-8 h-8 mx-auto stroke-1 mb-2 text-slate-600" />
                <p className="text-xs">Search for other players by username above.</p>
              </div>
            )}

          </div>
        )}
      </div>

    </div>
  );
};

export default FriendWidget;
