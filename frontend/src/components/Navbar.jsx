import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Shield, LogOut, Award, Users } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <header className="sticky top-0 z-50 w-full px-4 py-3 glass-panel rounded-none border-t-0 border-x-0 border-b border-[rgba(255,255,255,0.06)] bg-slate-950/40 backdrop-blur-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center font-bold text-lg text-white shadow-[0_0_15px_rgba(244,63,94,0.3)] group-hover:scale-105 transition-transform">
            M
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-rose-400 via-rose-500 to-purple-500 bg-clip-text text-transparent tracking-wider">
            MAFIA<span className="font-light text-slate-300">VERSE</span>
          </span>
        </Link>

        {/* User profile and actions */}
        <div className="flex items-center gap-4">
          
          {/* Quick stats */}
          <div className="hidden md:flex items-center gap-4 text-xs text-slate-400 border-r border-slate-800 pr-4">
            <span className="flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-rose-500" />
              Rank: <span className="font-semibold text-slate-200">{user.rank || 'Bronze'}</span>
            </span>
            <span>
              Win Rate: <span className="font-semibold text-slate-200">{user.winRate || 0}%</span>
            </span>
          </div>

          {/* Admin Navigation */}
          {user.isAdmin && (
            <Link 
              to="/admin" 
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
            >
              <Shield className="w-3.5 h-3.5" />
              Admin Panel
            </Link>
          )}

          {/* User profile snippet */}
          <div className="flex items-center gap-2.5">
            <img 
              src={user.avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${user.username}`} 
              alt={user.username} 
              className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 shadow-inner"
            />
            <div className="flex flex-col text-left">
              <span className="text-sm font-semibold text-slate-200">{user.username}</span>
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Online
              </span>
            </div>
          </div>

          {/* Logout button */}
          <button 
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-900/50 transition-all cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>

        </div>
      </div>
    </header>
  );
};

export default Navbar;
