import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { 
  Compass, Eye, Heart, ShieldAlert, Users, Send, 
  HelpCircle, Skull, Moon, Sun, Vote, Trophy, ArrowLeft 
} from 'lucide-react';

const GameArena = () => {
  const {
    roomCode,
    phase,
    dayCount,
    timer,
    players,
    settings,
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
    submitNightAction,
    submitVote,
    sendChatMessage,
    leaveRoom
  } = useGame();

  const { user } = useAuth();
  const [showRole, setShowRole] = useState(false);
  const [chatInput, setChatInput] = useState('');
  
  const chatEndRef = useRef(null);
  const historyEndRef = useRef(null);

  // Auto scroll chat & history
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats]);

  useEffect(() => {
    historyEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [gameHistory]);

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChatMessage(chatInput);
    setChatInput('');
  };

  // Chat channel determination
  const getChatChannel = () => {
    if (!myAlive) return { name: 'Dead Chat', color: 'text-slate-400 border-slate-700 bg-slate-950/60' };
    if (phase === 'night') {
      if (myRole === 'Mafia') return { name: 'Mafia Chat (Night)', color: 'text-rose-400 border-rose-950 bg-rose-950/20' };
      return { name: 'Muted (Night)', color: 'text-slate-600 border-slate-900 bg-slate-950/40' };
    }
    if (phase === 'voting') return { name: 'All Chat (Voting)', color: 'text-amber-400 border-amber-950 bg-amber-950/20' };
    return { name: 'All Chat (Day)', color: 'text-emerald-400 border-emerald-950 bg-emerald-950/10' };
  };

  const currentChannel = getChatChannel();

  // Filter chats by channel visibility
  const visibleChats = chats.filter(chat => {
    if (!myAlive) {
      return chat.channel === 'dead'; // Dead players only see Dead Chat
    }
    if (phase === 'night') {
      if (myRole === 'Mafia') {
        return chat.channel === 'mafia'; // Mafia see Mafia Chat
      }
      return false; // Others are muted
    }
    // Day discussions show all day chats
    return chat.channel === 'day';
  });

  // Role info helpers
  const getRoleInfo = (role) => {
    switch(role) {
      case 'Mafia':
        return {
          title: 'Mafia',
          desc: 'Your objective is to eliminate all villagers. Vote every night to kill one citizen.',
          icon: <Skull className="w-12 h-12 text-rose-500 animate-pulse" />,
          badge: 'role-mafia'
        };
      case 'Doctor':
        return {
          title: 'Doctor',
          desc: 'Your objective is to protect villagers. Choose one player every night to protect from Mafia.',
          icon: <Heart className="w-12 h-12 text-emerald-500 animate-pulse" />,
          badge: 'role-doctor'
        };
      case 'Detective':
        return {
          title: 'Detective',
          desc: 'Your objective is to expose the Mafia. Investigate one player nightly to check their alignment.',
          icon: <Compass className="w-12 h-12 text-cyan-500 animate-pulse" />,
          badge: 'role-detective'
        };
      default:
        return {
          title: 'Villager',
          desc: 'Your objective is to find and vote out all Mafia members during the Day phase.',
          icon: <Users className="w-12 h-12 text-slate-400 animate-pulse" />,
          badge: 'role-villager'
        };
    }
  };

  const myRoleInfo = getRoleInfo(myRole);

  // Renders role color theme class based on phase
  const getPhaseContainerClass = () => {
    if (phase === 'night') return 'phase-night-overlay min-h-screen text-slate-300 transition-all duration-700 relative';
    return 'phase-day-overlay min-h-screen text-slate-300 transition-all duration-700 relative';
  };

  return (
    <div className={getPhaseContainerClass()}>
      
      {/* Dynamic Overlay Announcement Banner */}
      {announcements.length > 0 && (
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-50 w-full max-w-md px-4 pointer-events-none">
          {announcements.map((ann, i) => (
            <div 
              key={i} 
              className="glass-panel-heavy p-4 border-l-4 border-l-rose-500 border-rose-500/20 text-left rounded-xl shadow-2xl mb-2 animate-bounce pointer-events-auto"
            >
              <h4 className="text-sm font-extrabold text-rose-400 flex items-center gap-1.5">
                <Skull className="w-4 h-4" />
                {ann.title}
              </h4>
              <p className="text-xs text-slate-200 mt-1">{ann.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* Main layout */}
      <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col h-[calc(100vh-80px)]">
        
        {/* TOP PANEL: Game State Dashboard */}
        <div className="glass-panel p-4 flex flex-col md:flex-row items-center justify-between gap-4 border border-[rgba(255,255,255,0.06)] bg-slate-950/30 backdrop-blur-md mb-6 text-left">
          
          <div className="flex items-center gap-4">
            {/* Phase icon and title */}
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold shadow-md ${
              phase === 'night' 
                ? 'bg-purple-950/60 text-purple-400 border border-purple-500/30 pulse-active-red' 
                : 'bg-amber-950/60 text-amber-400 border border-amber-500/30'
            }`}>
              {phase === 'night' ? <Moon className="w-6 h-6" /> : <Sun className="w-6 h-6 animate-spin" style={{ animationDuration: '40s' }} />}
            </div>
            
            <div>
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                Phase {dayCount}
              </span>
              <h2 className="text-lg font-extrabold tracking-wide text-slate-200 capitalize">
                {phase.replace('-', ' ')}
              </h2>
            </div>
          </div>

          {/* Secret role card peek */}
          <div className="flex gap-3">
            
            {/* Reveal Role */}
            <div className="glass-panel px-4 py-2 flex items-center gap-3 border border-[rgba(255,255,255,0.04)] bg-slate-900/40">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Secret Role:</span>
              <button
                onClick={() => setShowRole(!showRole)}
                className={`px-3 py-1 rounded text-xs font-bold transition-all cursor-pointer ${
                  showRole 
                    ? myRoleInfo.badge 
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {showRole ? myRoleInfo.title : 'Reveal'}
              </button>
            </div>

            {/* Timer countdown */}
            <div className={`px-5 py-2.5 rounded-xl border flex items-center gap-2 font-bold shadow-lg transition-all ${
              timer <= 10 
                ? 'bg-rose-500/10 text-rose-500 border-rose-500/40 pulse-active-red animate-pulse' 
                : 'bg-slate-900/60 text-slate-100 border-slate-800'
            }`}>
              <span className="text-[10px] uppercase text-slate-400 font-semibold tracking-wider">Timer:</span>
              <span className="font-mono text-lg">{timer}s</span>
            </div>
          </div>

        </div>

        {/* MIDDLE SECTION: Play Arena Split Panels */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-0">
          
          {/* PANEL 1: Live Event Logs / Feed */}
          <div className="lg:col-span-1 glass-panel p-4 flex flex-col h-full border border-[rgba(255,255,255,0.06)] bg-slate-950/20 text-left">
            <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-2 mb-3">
              Event Timeline
            </h3>
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-slate-400 font-medium">
              {gameHistory.map((history, index) => (
                <div key={index} className="text-[10px] leading-relaxed p-2 rounded-lg bg-slate-900/30 border border-slate-900/50">
                  {history}
                </div>
              ))}
              <div ref={historyEndRef} />
            </div>
          </div>

          {/* PANEL 2: Players Circle / Arena (Col span 2) */}
          <div className="lg:col-span-2 flex flex-col gap-4 h-full min-h-0 text-left">
            
            <div className="flex-1 glass-panel p-5 overflow-y-auto flex flex-col justify-between border border-[rgba(255,255,255,0.06)] bg-slate-900/10">
              
              {/* Player Cards Area */}
              <div>
                <h3 className="text-xs font-extrabold text-slate-400 uppercase tracking-wider border-b border-slate-900 pb-2 mb-4">
                  Surviving Citizens ({players.filter(p=>p.alive).length} / {players.length})
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {players.map(player => {
                    const isSelf = player.userId.toString() === user?._id?.toString();
                    
                    // Count total votes pointing at this player
                    const votersForThisPlayer = Object.entries(votes)
                      .filter(([voterId, votedId]) => votedId === player.userId.toString())
                      .map(([voterId]) => players.find(p => p.userId.toString() === voterId)?.username || '');

                    // Check if targeted by mafia during Night
                    const isMafiaTarget = Object.values(mafiaTargets).includes(player.userId.toString());

                    return (
                      <div 
                        key={player.userId}
                        className={`relative p-3 rounded-xl border flex flex-col items-center text-center transition-all ${
                          !player.alive 
                            ? 'bg-slate-950/40 border-slate-950/80 opacity-45' 
                            : isSelf
                              ? 'bg-rose-500/5 border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.05)]'
                              : 'bg-slate-900/50 border-slate-800 hover:border-slate-700/60'
                        }`}
                      >
                        {/* Alive indicator */}
                        <div className="relative">
                          <img 
                            src={player.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.username}`} 
                            alt={player.username}
                            className={`w-12 h-12 rounded-full border shadow-inner ${
                              !player.alive 
                                ? 'bg-slate-900 border-slate-950 filter grayscale' 
                                : 'bg-slate-800 border-slate-700'
                            }`}
                          />
                          
                          {/* Dead status badge overlay */}
                          {!player.alive && (
                            <span className="absolute -top-1.5 -right-1.5 bg-rose-950 text-rose-500 border border-rose-800/40 p-0.5 rounded-full" title="Eliminated">
                              <Skull className="w-3.5 h-3.5 fill-rose-950" />
                            </span>
                          )}

                          {/* Connection disconnected status */}
                          {player.disconnected && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-slate-500 border border-slate-900 animate-pulse" title="Disconnected" />
                          )}
                        </div>

                        {/* Username and reveal Role (only if self, same mafia, or dead-reveal game-over) */}
                        <div className="mt-2.5">
                          <span className={`text-xs font-bold block truncate max-w-[120px] ${
                            !player.alive ? 'text-slate-500 line-through' : 'text-slate-200'
                          }`}>
                            {player.username} {isSelf && '(You)'}
                          </span>
                          
                          {player.role && (
                            <span className={`text-[9px] font-extrabold uppercase mt-0.5 px-1.5 py-0.2 rounded border ${
                              player.role === 'Mafia' ? 'role-mafia' :
                              player.role === 'Doctor' ? 'role-doctor' :
                              player.role === 'Detective' ? 'role-detective' : 'role-villager'
                            }`}>
                              {player.role}
                            </span>
                          )}
                        </div>

                        {/* Day Voting Indicators */}
                        {phase === 'voting' && votersForThisPlayer.length > 0 && (
                          <div className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-amber-500 text-slate-950 text-[8px] font-bold px-1.5 py-0.5 rounded-full shadow border border-amber-600 flex items-center gap-1 z-10">
                            <Vote className="w-2.5 h-2.5" />
                            Votes: {votersForThisPlayer.length}
                          </div>
                        )}

                        {/* Mafia targeting glow overlay */}
                        {phase === 'night' && myRole === 'Mafia' && isMafiaTarget && (
                          <div className="absolute inset-0 rounded-xl border border-rose-500 bg-rose-500/5 pulse-active-red pointer-events-none" />
                        )}
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* ACTION DRAWERS (Only visible if alive) */}
              {myAlive && (
                <div className="border-t border-slate-900 pt-4 mt-6">
                  
                  {/* NIGHT ACTION DRAWER */}
                  {phase === 'night' && (
                    <div className="space-y-3">
                      {actionsLeft ? (
                        <div>
                          <h4 className="text-[10px] font-extrabold text-rose-400 uppercase tracking-widest block mb-2">
                            Select Night Action Target
                          </h4>
                          <div className="flex flex-wrap gap-2">
                            {players
                              .filter(p => p.alive && (myRole !== 'Detective' || p.userId.toString() !== user?._id?.toString()))
                              .map(p => (
                                <button
                                  key={p.userId}
                                  onClick={() => submitNightAction(p.userId)}
                                  className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-rose-500 hover:text-slate-950 border border-slate-700/60 transition-all cursor-pointer"
                                >
                                  {p.username}
                                </button>
                              ))
                            }
                          </div>
                        </div>
                      ) : (
                        <div className="p-3 bg-slate-950/40 border border-slate-900 rounded-lg text-xs text-slate-500 text-center flex items-center justify-center gap-2">
                          {myRole === 'Villager' ? (
                            <>
                              <Sun className="w-4 h-4 text-slate-600" />
                              Villager: Sleep peacefully. The morning will reveal the Mafia's deeds...
                            </>
                          ) : (
                            <>
                              <Check className="w-4 h-4 text-emerald-500" />
                              Action submitted. Waiting for other secret roles...
                            </>
                          )}
                        </div>
                      )}

                      {/* Detective Private Inquiry Result Display */}
                      {myRole === 'Detective' && detectiveResult && (
                        <div className="p-3 rounded-lg bg-cyan-950/20 border border-cyan-800/40 text-xs text-cyan-400 flex items-center justify-between">
                          <span>Investigation Result for <strong>{detectiveResult.targetUsername}</strong>:</span>
                          <span className={`px-2 py-0.5 rounded font-extrabold border ${
                            detectiveResult.isMafia === 'Mafia' ? 'bg-rose-500/20 border-rose-500 text-rose-400' : 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          }`}>
                            {detectiveResult.isMafia}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* DAY VOTING DRAWER */}
                  {phase === 'voting' && (
                    <div>
                      <h4 className="text-[10px] font-extrabold text-amber-500 uppercase tracking-widest block mb-2">
                        Cast Your Vote
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {players
                          .filter(p => p.alive)
                          .map(p => (
                            <button
                              key={p.userId}
                              onClick={() => submitVote(p.userId)}
                              className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-amber-500 hover:text-slate-950 border border-slate-700 transition-all cursor-pointer"
                            >
                              Vote {p.username}
                            </button>
                          ))
                        }
                        <button
                          onClick={() => submitVote('skip')}
                          className="px-3 py-2 text-xs font-semibold rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
                        >
                          Skip Vote
                        </button>
                      </div>
                    </div>
                  )}

                  {/* DAY DISCUSSION DRAWER */}
                  {phase === 'day-discussion' && (
                    <div className="p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-lg text-xs text-emerald-400 text-center flex items-center justify-center gap-2">
                      <Volume2 className="w-4 h-4 text-emerald-500 animate-pulse" />
                      Day Discussion active. Chat openly with other alive citizens to find the Mafia.
                    </div>
                  )}

                </div>
              )}

            </div>

          </div>

          {/* PANEL 3: Active Chats Panel */}
          <div className="lg:col-span-1 glass-panel flex flex-col h-full border border-[rgba(255,255,255,0.06)] bg-slate-950/20">
            
            {/* Header */}
            <div className={`border-b p-3 flex justify-between items-center text-xs font-bold uppercase tracking-wider ${currentChannel.color}`}>
              <span>{currentChannel.name}</span>
            </div>

            {/* Chats scrolling logs */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 max-h-[260px] lg:max-h-none">
              {visibleChats.map((chat, idx) => (
                <div key={idx} className="flex gap-2 text-[11px] text-left">
                  <img 
                    src={chat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${chat.username}`} 
                    alt={chat.username} 
                    className="w-6 h-6 rounded-full bg-slate-800"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-slate-300 block mb-0.5">{chat.username}</span>
                    <p className="text-slate-400 bg-slate-950/60 p-2 rounded-lg border border-slate-900 inline-block break-words max-w-full font-medium">
                      {chat.text}
                    </p>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Input Form (Disabled if muted) */}
            <form onSubmit={handleSendChat} className="border-t border-slate-900 p-2.5 bg-slate-950/40 flex gap-2">
              <input
                type="text"
                disabled={phase === 'night' && myRole !== 'Mafia' && myAlive}
                placeholder={phase === 'night' && myRole !== 'Mafia' && myAlive ? 'Muted during night...' : 'Chat with players...'}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs glass-input disabled:opacity-40"
              />
              <button 
                type="submit"
                disabled={phase === 'night' && myRole !== 'Mafia' && myAlive}
                className="p-2 rounded-lg bg-rose-500 text-slate-950 hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer flex items-center justify-center"
              >
                <Send className="w-3 h-3 stroke-[2.5]" />
              </button>
            </form>

          </div>

        </div>

      </div>

      {/* Role Assignment Intro Overlay */}
      {phase === 'role-assignment' && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col items-center justify-center p-4">
          <div className="max-w-md w-full glass-panel-heavy p-8 border border-slate-800 text-center float-slow">
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">Roles Distributed</span>
            <h2 className="text-2xl font-extrabold text-slate-100 mt-2">Secret Role Assignment</h2>
            
            <div className="my-8 flex justify-center">
              {myRoleInfo.icon}
            </div>

            <h3 className="text-lg font-bold text-slate-200">
              You are the <span className={`px-2 py-0.5 rounded text-sm ${myRoleInfo.badge}`}>{myRoleInfo.title}</span>
            </h3>
            
            <p className="text-xs text-slate-400 mt-3 max-w-xs mx-auto leading-relaxed">
              {myRoleInfo.desc}
            </p>

            <p className="text-[10px] text-slate-500 mt-8 animate-pulse font-bold">
              Game starts shortly. Prepare yourself...
            </p>
          </div>
        </div>
      )}

      {/* Game Over Screen Overlay */}
      {phase === 'game-over' && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col items-center justify-center p-4">
          <div className="max-w-lg w-full glass-panel-heavy p-8 border border-slate-800 text-center">
            <Trophy className="w-16 h-16 text-amber-500 mx-auto fill-amber-500 animate-bounce" />
            
            <span className="text-[10px] uppercase font-bold text-slate-500 mt-3 block tracking-widest">Victory Achieved</span>
            <h2 className="text-3xl font-extrabold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent mt-1 uppercase">
              {myRole === 'Mafia' && nightResults?.killed?.length === 0 ? 'Flawless Win!' : `${myRoleInfo.title} Side`}
            </h2>
            
            <p className="text-sm font-semibold text-slate-300 mt-2">
              Winner: <span className="text-amber-400 font-extrabold">{players.some(p => p.role === 'Mafia' && p.alive) ? 'MAFIA' : 'VILLAGERS'}</span>
            </p>

            {/* Players Role Summary Table */}
            <div className="mt-6 border border-slate-900 rounded-lg bg-slate-950/40 max-h-48 overflow-y-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-900 text-[10px] font-bold text-slate-500 uppercase text-left">
                    <th className="p-2">Player</th>
                    <th className="p-2">Role</th>
                    <th className="p-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-900/40 text-left">
                  {players.map(p => (
                    <tr key={p.userId} className="hover:bg-slate-900/20">
                      <td className="p-2 font-bold text-slate-300">{p.username}</td>
                      <td className="p-2 font-semibold">
                        <span className={`px-2 py-0.5 rounded text-[10px] border ${
                          p.role === 'Mafia' ? 'role-mafia' :
                          p.role === 'Doctor' ? 'role-doctor' :
                          p.role === 'Detective' ? 'role-detective' : 'role-villager'
                        }`}>
                          {p.role}
                        </span>
                      </td>
                      <td className="p-2 text-center font-bold">
                        {p.alive ? (
                          <span className="text-emerald-400">Survived</span>
                        ) : (
                          <span className="text-rose-500">Killed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button
              onClick={leaveRoom}
              className="w-full flex items-center justify-center gap-2 mt-8 px-5 py-3.5 bg-gradient-to-r from-rose-500 to-purple-600 hover:brightness-110 text-white rounded-lg text-sm font-extrabold transition-all cursor-pointer shadow-lg"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" /> Return to Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Error Alert Display */}
      {errorMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-rose-950 text-rose-300 border border-rose-800 rounded-lg shadow-xl text-xs font-semibold">
          {errorMsg}
        </div>
      )}

    </div>
  );
};

export default GameArena;
