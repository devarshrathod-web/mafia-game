import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Award, Trophy, Star, ShieldAlert } from 'lucide-react';

const Leaderboard = () => {
  const [timeframe, setTimeframe] = useState('all-time'); // 'daily', 'weekly', 'monthly', 'all-time'
  const [rankings, setRankings] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchRankings = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/users/leaderboard?timeframe=${timeframe}`);
      setRankings(res.data);
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRankings();
  }, [timeframe]);

  return (
    <div className="glass-panel p-5 border border-[rgba(255,255,255,0.06)] flex flex-col h-[480px] w-full text-left">
      
      {/* Header and timeframe tabs */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between border-b border-slate-800 pb-3">
        <h2 className="text-lg font-bold text-slate-200 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          Global Leaderboards
        </h2>
        
        {/* Timeframe Buttons */}
        <div className="flex gap-1 bg-slate-950/40 p-1 rounded-lg border border-slate-900 w-full sm:w-auto overflow-x-auto">
          {['daily', 'weekly', 'monthly', 'all-time'].map(tf => (
            <button
              key={tf}
              onClick={() => setTimeframe(tf)}
              className={`px-3 py-1.5 rounded-md text-[10px] sm:text-xs font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                timeframe === tf 
                  ? 'bg-rose-500 text-white shadow-sm' 
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tf.replace('-', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Rankings list */}
      <div className="flex-1 overflow-y-auto mt-4">
        {loading ? (
          <div className="text-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-slate-600 border-t-rose-500 animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-500">Retrieving rankings...</p>
          </div>
        ) : rankings.length === 0 ? (
          <div className="text-center py-20 text-slate-500">
            <ShieldAlert className="w-10 h-10 mx-auto stroke-1 text-slate-600 mb-2" />
            <p className="text-sm font-semibold">No records found</p>
            <p className="text-xs text-slate-600 mt-1">Play matches in this timeframe to establish rankings!</p>
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-[10px] font-bold text-slate-400 uppercase border-b border-slate-900/60 pb-2">
                <th className="py-2 text-left w-12 pl-2">Rank</th>
                <th className="py-2 text-left">Player</th>
                <th className="py-2 text-center">Played</th>
                <th className="py-2 text-center">Wins</th>
                <th className="py-2 text-center">Win Rate</th>
                <th className="py-2 text-center pr-2">MVPs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/30 text-xs">
              {rankings.map((player, index) => {
                const rankNumber = index + 1;
                // Highlight styles for top 3
                let rankBadge = <span className="font-semibold text-slate-400 pl-1">{rankNumber}</span>;
                if (rankNumber === 1) rankBadge = <Star className="w-4.5 h-4.5 text-amber-500 fill-amber-500" />;
                if (rankNumber === 2) rankBadge = <Award className="w-4.5 h-4.5 text-slate-300 fill-slate-300" />;
                if (rankNumber === 3) rankBadge = <Award className="w-4.5 h-4.5 text-amber-700 fill-amber-700" />;

                return (
                  <tr key={player._id} className="hover:bg-slate-900/30 transition-all">
                    <td className="py-3 text-left pl-2 flex items-center justify-center h-full">
                      {rankBadge}
                    </td>
                    <td className="py-3 text-left">
                      <div className="flex items-center gap-2.5">
                        <img 
                          src={player.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${player.username}`} 
                          alt={player.username} 
                          className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700"
                        />
                        <div className="flex flex-col text-left">
                          <span className="font-bold text-slate-200">{player.username}</span>
                          <span className="text-[9px] text-slate-500 font-semibold">{player.rank || 'Bronze'}</span>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 text-center text-slate-300 font-medium">{player.gamesPlayed}</td>
                    <td className="py-3 text-center text-slate-300 font-medium">{player.wins}</td>
                    <td className="py-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        player.winRate >= 60 ? 'bg-emerald-500/10 text-emerald-400' :
                        player.winRate >= 50 ? 'bg-blue-500/10 text-blue-400' :
                        'bg-slate-500/10 text-slate-400'
                      }`}>
                        {player.winRate}%
                      </span>
                    </td>
                    <td className="py-3 text-center text-amber-400 font-bold pr-2">{player.mvpAwards || 0}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
};

export default Leaderboard;
