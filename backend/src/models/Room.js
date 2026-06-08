import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  roomCode: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  players: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  settings: {
    roomName: {
      type: String,
      default: function() {
        return `${this.roomCode}'s Room`;
      }
    },
    maxPlayers: {
      type: Number,
      default: 10,
      min: 4,
      max: 16
    },
    isPrivate: {
      type: Boolean,
      default: false
    },
    password: {
      type: String,
      default: ''
    },
    numMafia: {
      type: Number,
      default: 2,
      min: 1
    },
    timerDuration: {
      type: Number,
      default: 60, // seconds per phase
      min: 10,
      max: 300
    }
  },
  status: {
    type: String,
    enum: ['waiting', 'playing', 'finished'],
    default: 'waiting'
  }
}, { timestamps: true });

const Room = mongoose.model('Room', roomSchema);
export default Room;
