import mongoose from 'mongoose';

const gamePlayerSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  username: {
    type: String,
    required: true
  },
  avatar: String,
  role: {
    type: String,
    enum: ['Mafia', 'Doctor', 'Detective', 'Villager'],
    required: true
  },
  survived: {
    type: Boolean,
    default: true
  },
  isMvp: {
    type: Boolean,
    default: false
  }
});

const gameSchema = new mongoose.Schema({
  roomCode: {
    type: String,
    required: true
  },
  gameHistory: {
    type: [String],
    default: []
  },
  winner: {
    type: String,
    enum: ['Mafia', 'Villagers'],
    required: true
  },
  duration: {
    type: Number, // in seconds
    default: 0
  },
  players: [gamePlayerSchema]
}, { timestamps: true });

const Game = mongoose.model('Game', gameSchema);
export default Game;
