import User from '../models/User.js';
import jwt from 'jsonwebtoken';

// Helper to generate JWT Token
const generateToken = (id, rememberMe) => {
  const expiresIn = rememberMe ? '30d' : '1d';
  return jwt.sign({ id }, process.env.JWT_SECRET || 'mafiaverse_super_secret_key', {
    expiresIn
  });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res) => {
  const { username, email, password, avatar } = req.body;
  
  try {
    // 1. Validation
    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Please provide username, email and password' });
    }
    
    if (username.length < 3 || username.length > 20) {
      return res.status(400).json({ message: 'Username must be between 3 and 20 characters' });
    }
    
    // Strong password check: min 6 chars, containing letters & numbers
    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({ 
        message: 'Password must be at least 6 characters long and contain both letters and numbers' 
      });
    }
    
    // 2. Check if user exists
    const emailExists = await User.findOne({ email });
    if (emailExists) {
      return res.status(400).json({ message: 'Email is already registered' });
    }
    
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      return res.status(400).json({ message: 'Username is already taken' });
    }
    
    // 3. Setup avatar
    const finalAvatar = avatar || `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(username)}`;
    
    // 4. Create User
    const user = await User.create({
      username,
      email,
      password,
      avatar: finalAvatar
    });
    
    if (user) {
      // Check if this is the first user overall. If yes, make them an admin.
      const userCount = await User.countDocuments();
      if (userCount === 1) {
        user.isAdmin = true;
        await user.save();
      }
      
      return res.status(201).json({
        _id: user._id,
        username: user.username,
        email: user.email,
        avatar: user.avatar,
        isAdmin: user.isAdmin,
        token: generateToken(user._id, false)
      });
    } else {
      return res.status(400).json({ message: 'Invalid user data' });
    }
    
  } catch (error) {
    console.error('Registration error:', error);
    return res.status(500).json({ message: 'Server error during registration' });
  }
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res) => {
  const { usernameOrEmail, password, rememberMe } = req.body;
  
  try {
    if (!usernameOrEmail || !password) {
      return res.status(400).json({ message: 'Please enter username/email and password' });
    }
    
    // Find user by username or email
    const user = await User.findOne({
      $or: [
        { email: usernameOrEmail.toLowerCase() },
        { username: usernameOrEmail }
      ]
    });
    
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    if (user.isBanned) {
      return res.status(403).json({ message: 'Your account has been banned. Please contact administration.' });
    }
    
    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    return res.json({
      _id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      isAdmin: user.isAdmin,
      gamesPlayed: user.gamesPlayed,
      wins: user.wins,
      losses: user.losses,
      winRate: user.winRate,
      rank: user.rank,
      achievements: user.achievements,
      token: generateToken(user._id, rememberMe)
    });
    
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Server error during login' });
  }
};

// @desc    Get user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (user) {
      return res.json(user);
    } else {
      return res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Get profile error:', error);
    return res.status(500).json({ message: 'Server error fetching profile' });
  }
};

// @desc    Update user avatar
// @route   PUT /api/auth/avatar
// @access  Private
export const updateAvatar = async (req, res) => {
  const { avatar } = req.body;
  if (!avatar) {
    return res.status(400).json({ message: 'Avatar URL is required' });
  }
  
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      user.avatar = avatar;
      const updatedUser = await user.save();
      return res.json({
        _id: updatedUser._id,
        avatar: updatedUser.avatar
      });
    } else {
      return res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    console.error('Update avatar error:', error);
    return res.status(500).json({ message: 'Server error updating avatar' });
  }
};
