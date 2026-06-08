import React, { useState, useRef, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { Users, Shield, Copy, Check, Play, LogOut, Send, Volume2, ShieldAlert } from 'lucide-react';

const WaitingLobby = () => {
  const {
    roomCode,
    players,
    host,
    settings,
    chats,
    errorMsg,
    leaveRoom,
    toggleReady,
    startGame,
    sendChatMessage,
    updateSettings,
    kickPlayer
  } = useGame();
  
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [chatInput, setChatInput] = useState('');
  
  // Settings edit states (local sync)
  const isHost = host.toString() === user?._id?.toString();
  const activePlayer = players.find(p => p.userId.toString() === user?._id?.toString());
  const isReady = activePlayer?.ready || false;

  const chatEndRef = useRef(null);

  // Auto scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chats]);

  const copyRoomCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSettingsChange = (field, value) => {
    if (!isHost) return;
    const updated = {
      roomName: settings.roomName,
      maxPlayers: settings.maxPlayers,
      isPrivate: settings.isPrivate,
      password: settings.password,
      numMafia: settings.numMafia,
      timerDuration: settings.timerDuration,
      [field]: value
    };
    updateSettings(updated);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    sendChatMessage(chatInput);
    setChatInput('');
  };

  // Determine start eligibility: at least 4 players, and all ready
  const allReady = players.every(p => p.ready);
  const canStart = allReady && players.length >= 4;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col lg:flex-row gap-6 h-[calc(100vh-80px)] text-left">
      
      {/* LEFT PANEL: Room Details and Settings */}
      <div className="w-full lg:w-1/4 flex flex-col gap-4">
        
        {/* Room Code Card */}
        <div className="glass-panel p-5 relative border border-[rgba(255,255,255,0.06)] bg-slate-900/20">
          <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Room Code</span>
          <div className="flex items-center justify-between mt-1">
            <span className="font-mono text-2xl font-bold tracking-widest text-slate-100">{roomCode}</span>
            <button 
              onClick={copyRoomCode}
              className="p-1.5 rounded-lg bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
              title="Copy Room Code"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[10px] text-slate-500 mt-2">Share this code with friends to join.</p>
        </div>

        {/* Room Settings Card */}
        <div className="glass-panel p-5 flex-1 flex flex-col justify-between border border-[rgba(255,255,255,0.06)] bg-slate-900/20">
          <div>
            <h3 className="text-sm font-bold text-slate-300 border-b border-slate-900 pb-2 mb-4 uppercase tracking-wider">
              Room Settings
            </h3>
            
            <div className="space-y-4">
              
              {/* Room Name */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Room Name</label>
                <input
                  type="text"
                  disabled={!isHost}
                  value={settings.roomName}
                  onChange={(e) => handleSettingsChange('roomName', e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs glass-input font-medium disabled:opacity-60"
                />
              </div>

              {/* Max Players */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Max Players ({settings.maxPlayers})</label>
                <input
                  type="range"
                  min={4}
                  max={16}
                  disabled={!isHost}
                  value={settings.maxPlayers}
                  onChange={(e) => handleSettingsChange('maxPlayers', parseInt(e.target.value))}
                  className="w-full accent-rose-500 disabled:opacity-50"
                />
              </div>

              {/* Number of Mafia */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Mafia Count ({settings.numMafia})</label>
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, Math.floor(players.length / 2) - 1)}
                  disabled={!isHost}
                  value={settings.numMafia}
                  onChange={(e) => handleSettingsChange('numMafia', parseInt(e.target.value))}
                  className="w-full accent-rose-500 disabled:opacity-50"
                />
              </div>

              {/* Phase Timer */}
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Phase Timer ({settings.timerDuration}s)</label>
                <select
                  disabled={!isHost}
                  value={settings.timerDuration}
                  onChange={(e) => handleSettingsChange('timerDuration', parseInt(e.target.value))}
                  className="w-full px-2.5 py-1.5 text-xs glass-input font-medium disabled:opacity-60 bg-slate-950"
                >
                  <option value={30}>30 Seconds (Fast)</option>
                  <option value={60}>60 Seconds (Normal)</option>
                  <option value={90}>90 Seconds (Strategic)</option>
                  <option value={120}>120 Seconds (Casual)</option>
                </select>
              </div>

              {/* Private Lobby Switch */}
              <div className="flex items-center justify-between border-t border-slate-900 pt-3">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Private Lobby</span>
                <input
                  type="checkbox"
                  disabled={!isHost}
                  checked={settings.isPrivate}
                  onChange={(e) => handleSettingsChange('isPrivate', e.target.checked)}
                  className="w-4 h-4 accent-rose-500 rounded border-slate-800 bg-slate-950 disabled:opacity-60 cursor-pointer"
                />
              </div>

              {/* Password */}
              {settings.isPrivate && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Room Password</label>
                  <input
                    type="text"
                    disabled={!isHost}
                    placeholder="Enter password"
                    value={settings.password}
                    onChange={(e) => handleSettingsChange('password', e.target.value)}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tracking-wider glass-input disabled:opacity-60"
                  />
                </div>
              )}

            </div>
          </div>

          {/* Leave Button */}
          <button
            onClick={leaveRoom}
            className="w-full flex items-center justify-center gap-2 mt-6 px-4 py-2 bg-slate-950 border border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-slate-200 rounded-lg text-sm font-semibold transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" /> Leave Room
          </button>
        </div>

      </div>

      {/* MIDDLE PANEL: Connected Players Grid */}
      <div className="flex-1 flex flex-col glass-panel p-5 border border-[rgba(255,255,255,0.06)] bg-slate-900/10">
        <div className="flex justify-between items-center border-b border-slate-900 pb-3 mb-4">
          <h2 className="text-base font-bold text-slate-200 flex items-center gap-2">
            <Users className="w-5 h-5 text-rose-500" />
            Connected Players ({players.length} / {settings.maxPlayers})
          </h2>
          
          {players.length < 4 && (
            <span className="text-[10px] text-amber-500 font-bold bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Minimum 4 players required
            </span>
          )}
        </div>

        {/* Players Grid */}
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto pr-1">
          {players.map(player => {
            const playerIsHost = player.userId.toString() === host.toString();
            
            return (
              <div 
                key={player.userId}
                className={`flex items-center justify-between p-3.5 rounded-xl border transition-all ${
                  player.ready 
                    ? 'bg-emerald-500/5 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.02)]' 
                    : 'bg-slate-900/40 border-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <img 
                      src={player.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.username}`} 
                      alt={player.username}
                      className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 shadow-inner"
                    />
                    {playerIsHost && (
                      <span className="absolute -top-1 -left-1 bg-amber-500 text-slate-950 p-0.5 rounded-full" title="Host">
                        <Shield className="w-3 h-3 fill-slate-950" />
                      </span>
                    )}
                  </div>
                  
                  <div className="text-left">
                    <span className="text-sm font-bold text-slate-200 block truncate max-w-[100px]">
                      {player.username}
                    </span>
                    <span className={`text-[9px] font-bold uppercase ${
                      player.ready ? 'text-emerald-400' : 'text-slate-500'
                    }`}>
                      {player.ready ? 'Ready' : 'Not Ready'}
                    </span>
                  </div>
                </div>

                {/* Kick Controls (Host only, and cannot kick self) */}
                {isHost && player.userId.toString() !== user?._id?.toString() && (
                  <button
                    onClick={() => kickPlayer(player.userId)}
                    className="text-xs text-slate-500 hover:text-rose-500 hover:bg-rose-500/10 p-1.5 rounded transition-all cursor-pointer font-bold"
                    title="Kick Player"
                  >
                    Kick
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Lobby Actions */}
        <div className="border-t border-slate-900 pt-4 mt-4 flex flex-col sm:flex-row gap-3">
          
          {/* Ready Button */}
          {!isHost && (
            <button
              onClick={() => toggleReady(!isReady)}
              className={`flex-1 py-3.5 rounded-lg text-sm font-bold uppercase tracking-wider shadow-lg transition-all cursor-pointer ${
                isReady 
                  ? 'bg-emerald-500 hover:bg-emerald-600 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)]' 
                  : 'bg-slate-800 border border-slate-700 hover:bg-slate-750 text-slate-200'
              }`}
            >
              {isReady ? 'Unready' : 'Ready Up'}
            </button>
          )}

          {/* Start Game Button (Host only) */}
          {isHost && (
            <button
              onClick={startGame}
              disabled={!canStart}
              className={`flex-1 flex items-center justify-center gap-2 py-3.5 rounded-lg text-sm font-bold uppercase tracking-wider text-slate-950 transition-all cursor-pointer ${
                canStart
                  ? 'bg-gradient-to-r from-rose-500 via-rose-500 to-purple-600 hover:scale-[1.01] hover:brightness-110 shadow-[0_0_20px_rgba(244,63,94,0.35)] font-extrabold'
                  : 'bg-slate-800 border border-slate-800 text-slate-500 opacity-60 cursor-not-allowed'
              }`}
            >
              <Play className="w-4 h-4 fill-slate-950" /> Start Game
            </button>
          )}

        </div>

      </div>

      {/* RIGHT PANEL: Lobby Chat */}
      <div className="w-full lg:w-1/3 flex flex-col glass-panel border border-[rgba(255,255,255,0.06)] bg-slate-900/10">
        
        {/* Chat Title */}
        <div className="border-b border-slate-900 p-4 flex items-center justify-between">
          <span className="text-sm font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-rose-500" />
            Lobby Chat
          </span>
        </div>

        {/* Message Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[300px] lg:max-h-none">
          {chats.filter(c => c.channel === 'lobby').map((chat, idx) => (
            <div key={idx} className="flex gap-2.5 text-xs text-left">
              <img 
                src={chat.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${chat.username}`} 
                alt={chat.username} 
                className="w-6.5 h-6.5 rounded-full bg-slate-800 border border-slate-700"
              />
              <div className="flex-1 min-w-0">
                <span className="font-bold text-slate-300 block mb-0.5">{chat.username}</span>
                <p className="text-slate-400 bg-slate-900/60 p-2 rounded-lg border border-[rgba(255,255,255,0.03)] inline-block break-words max-w-full">
                  {chat.text}
                </p>
              </div>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Chat Form */}
        <form onSubmit={handleSendChat} className="border-t border-slate-900 p-3 bg-slate-950/20 flex gap-2">
          <input
            type="text"
            placeholder="Type a message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            className="flex-1 px-3 py-2 text-xs glass-input"
          />
          <button 
            type="submit"
            className="p-2.5 rounded-lg bg-rose-500 text-slate-950 font-bold hover:brightness-110 transition-all cursor-pointer flex items-center justify-center"
          >
            <Send className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        </form>

      </div>

      {/* Error Alert Display */}
      {errorMsg && (
        <div className="fixed bottom-6 right-6 z-50 px-4 py-3 bg-rose-950 text-rose-300 border border-rose-800 rounded-lg shadow-xl text-xs font-semibold animate-bounce">
          {errorMsg}
        </div>
      )}

    </div>
  );
};

export default WaitingLobby;
