import React, { createContext, useState, useEffect, useContext } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

// Configure API base URL
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
axios.defaults.baseURL = API_URL;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load token and profile on mount
  useEffect(() => {
    const loadSession = async () => {
      const storedToken = localStorage.getItem('mv_token') || sessionStorage.getItem('mv_token');
      if (storedToken) {
        try {
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
          const res = await axios.get('/auth/profile');
          setUser(res.data);
          setToken(storedToken);
        } catch (error) {
          console.error('Failed to restore session:', error);
          logout();
        }
      }
      setLoading(false);
    };
    loadSession();
  }, []);

  const login = async (usernameOrEmail, password, rememberMe) => {
    try {
      const res = await axios.post('/auth/login', { usernameOrEmail, password, rememberMe });
      const { token: receivedToken, ...userData } = res.data;
      
      setToken(receivedToken);
      setUser(userData);
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${receivedToken}`;
      
      if (rememberMe) {
        localStorage.setItem('mv_token', receivedToken);
      } else {
        sessionStorage.setItem('mv_token', receivedToken);
      }
      return { success: true };
    } catch (err) {
      console.error('Login error:', err);
      return {
        success: false,
        message: err.response?.data?.message || 'Login failed. Please check your credentials.'
      };
    }
  };

  const register = async (username, email, password, avatar) => {
    try {
      const res = await axios.post('/auth/register', { username, email, password, avatar });
      const { token: receivedToken, ...userData } = res.data;
      
      setToken(receivedToken);
      setUser(userData);
      
      axios.defaults.headers.common['Authorization'] = `Bearer ${receivedToken}`;
      sessionStorage.setItem('mv_token', receivedToken);
      
      return { success: true };
    } catch (err) {
      console.error('Registration error:', err);
      return {
        success: false,
        message: err.response?.data?.message || 'Registration failed.'
      };
    }
  };

  const updateProfileAvatar = async (newAvatar) => {
    try {
      const res = await axios.put('/auth/avatar', { avatar: newAvatar });
      setUser(prev => prev ? { ...prev, avatar: res.data.avatar } : null);
      return { success: true };
    } catch (err) {
      console.error('Update avatar error:', err);
      return { success: false, message: 'Failed to update avatar.' };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    delete axios.defaults.headers.common['Authorization'];
    localStorage.removeItem('mv_token');
    sessionStorage.removeItem('mv_token');
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, updateProfileAvatar }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
