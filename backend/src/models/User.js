import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const friendRequestSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['sent', 'received'],
    required: true
  }
}, { timestamps: true });

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 30
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  avatar: {
    type: String,
    default: '' // We can use Dicebear dynamic avatars: `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`
  },
  gamesPlayed: {
    type: Number,
    default: 0
  },
  wins: {
    type: Number,
    default: 0
  },
  losses: {
    type: Number,
    default: 0
  },
  winRate: {
    type: Number,
    default: 0 // Calculated dynamically (wins / gamesPlayed * 100)
  },
  rank: {
    type: String,
    default: 'Bronze' // Bronze, Silver, Gold, Platinum, Diamond, Legend
  },
  mvpAwards: {
    type: Number,
    default: 0
  },
  achievements: {
    type: [String],
    default: [] // 'First Win', '10 Wins', 'Mafia Master', 'Detective Genius', 'Survivor'
  },
  friends: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  friendRequests: [friendRequestSchema],
  isBanned: {
    type: Boolean,
    default: false
  },
  isAdmin: {
    type: Boolean,
    default: false
  }
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Calculate winRate on saves
userSchema.pre('save', function () {
  if (this.gamesPlayed > 0) {
    this.winRate = Math.round((this.wins / this.gamesPlayed) * 100);
  } else {
    this.winRate = 0;
  }
  
  // Assign Rank based on wins/played
  if (this.gamesPlayed >= 50 && this.winRate >= 60) {
    this.rank = 'Legend';
  } else if (this.gamesPlayed >= 30 && this.winRate >= 55) {
    this.rank = 'Diamond';
  } else if (this.gamesPlayed >= 20 && this.winRate >= 50) {
    this.rank = 'Platinum';
  } else if (this.gamesPlayed >= 10 && this.winRate >= 45) {
    this.rank = 'Gold';
  } else if (this.gamesPlayed >= 5 && this.winRate >= 40) {
    this.rank = 'Silver';
  } else {
    this.rank = 'Bronze';
  }
});

const User = mongoose.model('User', userSchema);
export default User;
