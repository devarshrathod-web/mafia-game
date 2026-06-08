import React from 'react';
import { X, Calendar, Clock, Trophy, Eye, ListTodo } from 'lucide-react';

const ReplayViewer = ({ game, onClose }) => {
  if (!game) return null;

  // Format timestamp
  const dateStr = new Date(game.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  const durationMin = Math.floor(game.duration / 60);
  const durationSec = game.duration % 60;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
      <div className="glass-panel-heavy p-6 max-w-2xl w-full border border-slate-800 flex flex-col max-h-[85vh] text-left">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-slate-800 pb-3">
          <div>
            <span className="text-[10px] uppercase font-bold text-rose-500 tracking-wider">Game Replay Logs</span>
            <h3 className="text-lg font-bold text-slate-200 mt-1 flex items-center gap-2">
              <ListTodo className="w-5 h-5 text-purple-400" />
              Room Code: {game.roomCode}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-850 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Info Banner */}
        <div className="grid grid-cols-3 gap-3 bg-slate-900/40 border border-[rgba(255,255,255,0.03)] rounded-xl p-3 my-4 text-xs font-semibold text-slate-400">
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider">Date Played</span>
            <span className="text-slate-300 flex items-center gap-1.5 mt-0.5">
              <Calendar className="w-3.5 h-3.5" /> {dateStr}
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider">Duration</span>
            <span className="text-slate-300 flex items-center gap-1.5 mt-0.5">
              <Clock className="w-3.5 h-3.5" /> {durationMin}m {durationSec}s
            </span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider">Winner</span>
            <span className="text-amber-400 flex items-center gap-1.5 mt-0.5 font-bold uppercase">
              <Trophy className="w-3.5 h-3.5 text-amber-500" /> {game.winner}
            </span>
          </div>
        </div>

        {/* Players Summary Grid */}
        <div className="mb-4">
          <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider mb-2">Participant Roles</h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {game.players.map((p, i) => (
              <div key={i} className="flex items-center gap-2 p-2 rounded-lg bg-slate-900/30 border border-slate-900">
                <img src={p.avatar} alt={p.username} className="w-6.5 h-6.5 rounded-full" />
                <div className="flex-1 min-w-0 text-left">
                  <span className="text-[10px] font-bold text-slate-300 block truncate leading-tight">{p.username}</span>
                  <span className={`text-[8px] font-bold uppercase tracking-wide leading-none ${
                    p.role === 'Mafia' ? 'text-rose-400' :
                    p.role === 'Doctor' ? 'text-emerald-400' :
                    p.role === 'Detective' ? 'text-cyan-400' : 'text-slate-400'
                  }`}>
                    {p.role} {p.isMvp && '👑'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Event Timeline Logs */}
        <div className="flex-1 overflow-y-auto pr-1">
          <h4 className="text-xs font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-900 pb-2 mb-3">
            Event Log Feed
          </h4>
          <div className="space-y-2.5">
            {game.gameHistory && game.gameHistory.length > 0 ? (
              game.gameHistory.map((history, idx) => {
                let badgeColor = 'bg-slate-900 border-slate-850 text-slate-300';
                if (history.includes('killed')) badgeColor = 'bg-rose-500/10 border-rose-500/20 text-rose-300';
                if (history.includes('saved')) badgeColor = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-300';
                if (history.includes('investigated')) badgeColor = 'bg-cyan-500/10 border-cyan-500/20 text-cyan-300';
                if (history.includes('eliminated') || history.includes('voted out')) badgeColor = 'bg-amber-500/10 border-amber-500/20 text-amber-300';

                return (
                  <div key={idx} className={`p-2.5 rounded-lg border text-xs font-medium ${badgeColor}`}>
                    {history}
                  </div>
                );
              })
            ) : (
              <p className="text-xs text-slate-600 text-center py-6">No historical records written.</p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default ReplayViewer;
