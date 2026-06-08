import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { User, Mail, Key, ShieldAlert, Sparkles } from 'lucide-react';

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('boss');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Preset seed avatars from Dicebear
  const presetSeeds = ['boss', 'shadow', 'clown', 'agent', 'doc', 'cyber'];
  const getAvatarUrl = (seed) => `https://api.dicebear.com/7.x/bottts/svg?seed=${seed}`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (username.length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }

    // Password validation: min 6 chars, contains letters & numbers
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/;
    if (!passwordRegex.test(password)) {
      setErrorMsg('Password must be at least 6 characters and contain both letters and numbers.');
      return;
    }

    setLoading(true);
    const result = await register(username, email, password, getAvatarUrl(selectedAvatar));
    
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
        
        {/* Title */}
        <h2 className="text-xl font-extrabold tracking-wider bg-gradient-to-r from-rose-400 via-rose-500 to-purple-500 bg-clip-text text-transparent">
          CREATE ACCOUNT
        </h2>
        <p className="text-xs text-slate-500 mt-1">Join the ultimate online Mafia arena</p>

        {errorMsg && (
          <div className="mt-4 p-3 rounded-lg bg-rose-950/40 border border-rose-800/40 text-xs text-rose-400 font-semibold flex items-center gap-2 text-left">
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-left">
          
          {/* Avatar Selector */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">Select Avatar</label>
            <div className="flex justify-between items-center gap-2 bg-slate-950/60 p-2 rounded-xl border border-slate-900">
              {presetSeeds.map(seed => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => setSelectedAvatar(seed)}
                  className={`w-9.5 h-9.5 rounded-full overflow-hidden border-2 transition-all hover:scale-105 cursor-pointer bg-slate-900 ${
                    selectedAvatar === seed 
                      ? 'border-rose-500 scale-105 shadow-[0_0_10px_rgba(244,63,94,0.4)]' 
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <img src={getAvatarUrl(seed)} alt={seed} className="w-full h-full" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Username</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
              <input
                type="text"
                required
                placeholder="villager_007"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s+/g, ''))}
                className="w-full pl-10 pr-4 py-2 text-sm glass-input"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4.5 w-4.5 text-slate-500" />
              <input
                type="email"
                required
                placeholder="citizen@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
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
                placeholder="Min. 6 chars (numbers + letters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm glass-input"
              />
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3 mt-4 rounded-lg bg-gradient-to-r from-rose-500 via-rose-500 to-purple-600 hover:brightness-110 shadow-lg shadow-rose-500/10 hover:shadow-rose-500/25 transition-all text-sm font-extrabold text-white cursor-pointer"
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
            ) : (
              <>
                <Sparkles className="w-4 h-4" /> REGISTER & LOG IN
              </>
            )}
          </button>
        </form>

        <p className="text-xs text-slate-500 mt-6">
          Already registered?{' '}
          <Link to="/login" className="text-rose-400 font-semibold hover:underline">
            Log In
          </Link>
        </p>

      </div>
    </div>
  );
};

export default Register;
