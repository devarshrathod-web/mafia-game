import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogIn, Key, Mail, ShieldAlert } from 'lucide-react';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [usernameOrEmail, setUsernameOrEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!usernameOrEmail.trim() || !password.trim()) {
      setErrorMsg('Please enter your credentials.');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    
    const result = await login(usernameOrEmail, password, rememberMe);
    
    if (result.success) {
      navigate('/');
    } else {
      setErrorMsg(result.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-slate-950">
      
      {/* Decorative ambient background lights */}
      <div className="absolute top-1/4 left-1/4 w-80 h-80 rounded-full bg-rose-500/10 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 rounded-full bg-purple-600/10 blur-[100px] pointer-events-none" />

      <div className="max-w-md w-full glass-panel-heavy p-8 border border-slate-800 text-center float-slow relative z-10">
        
        {/* Logo Icon */}
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-purple-600 flex items-center justify-center font-bold text-2xl text-white shadow-[0_0_25px_rgba(244,63,94,0.4)] mx-auto mb-4">
          M
        </div>

        <h1 className="text-2xl font-extrabold tracking-wider bg-gradient-to-r from-rose-400 via-rose-500 to-purple-500 bg-clip-text text-transparent">
          MAFIAVERSE
        </h1>
        <p className="text-xs text-slate-500 mt-1">Real-Time Multiplayer Mafia Game</p>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/40 text-xs text-rose-400 font-semibold flex items-center gap-2 text-left">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
          
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Username or Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
              <input
                type="text"
                required
                placeholder="mafia_boss"
                value={usernameOrEmail}
                onChange={(e) => setUsernameOrEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm glass-input"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Password</label>
            <div className="relative">
              <Key className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm glass-input"
              />
            </div>
          </div>

          {/* Remember Me */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-400 select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-3.5 h-3.5 accent-rose-500 rounded border-slate-800 bg-slate-950"
              />
              Remember Me
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 mt-2 rounded-lg bg-gradient-to-r from-rose-500 via-rose-500 to-purple-600 hover:brightness-110 shadow-lg shadow-rose-500/10 hover:shadow-rose-500/25 transition-all text-sm font-extrabold text-white cursor-pointer"
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" /> ENTER THE SHADOWS
              </>
            )}
          </button>
        </form>

        <p className="text-xs text-slate-500 mt-6">
          New to the Verse?{' '}
          <Link to="/register" className="text-rose-400 font-semibold hover:underline">
            Register Account
          </Link>
        </p>

      </div>
    </div>
  );
};

export default Login;
