import User from '../models/User.js';
import Game from '../models/Game.js';
import Room from '../models/Room.js';

// Helper to access active games in-memory from sockets (will be populated dynamically)
export let activeGamesTracker = { getActiveGames: () => [] };

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({}).select('-password').sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ message: 'Server error loading users' });
  }
};

// @desc    Ban a user
// @route   POST /api/admin/users/:id/ban
// @access  Private/Admin
export const banUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isAdmin) {
      return res.status(400).json({ message: 'You cannot ban an admin user' });
    }

    user.isBanned = true;
    await user.save();

    res.json({ message: `User ${user.username} has been banned`, userId: user._id });
  } catch (error) {
    console.error('Ban user error:', error);
    res.status(500).json({ message: 'Server error banning user' });
  }
};

// @desc    Unban a user
// @route   POST /api/admin/users/:id/unban
// @access  Private/Admin
export const unbanUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.isBanned = false;
    await user.save();

    res.json({ message: `User ${user.username} has been unbanned`, userId: user._id });
  } catch (error) {
    console.error('Unban user error:', error);
    res.status(500).json({ message: 'Server error unbanning user' });
  }
};

// @desc    Get system statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getSystemStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({});
    const bannedUsers = await User.countDocuments({ isBanned: true });
    const totalGamesFinished = await Game.countDocuments({});
    const activeRooms = await Room.countDocuments({ status: 'waiting' });
    
    // Aggregation: Count winner distributions
    const gameWinners = await Game.aggregate([
      { $group: { _id: '$winner', count: { $sum: 1 } } }
    ]);
    
    const winStats = {
      Mafia: 0,
      Villagers: 0
    };
    
    gameWinners.forEach(stat => {
      if (stat._id === 'Mafia') winStats.Mafia = stat.count;
      if (stat._id === 'Villagers') winStats.Villagers = stat.count;
    });

    const activeGamesList = activeGamesTracker.getActiveGames();

    res.json({
      totalUsers,
      bannedUsers,
      totalGamesFinished,
      activeWaitingRooms: activeRooms,
      activeOngoingGames: activeGamesList.length,
      winStats,
      activeGames: activeGamesList
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ message: 'Server error loading system statistics' });
  }
};

// @desc    Force delete a room
// @route   DELETE /api/admin/rooms/:roomCode
// @access  Private/Admin
export const adminDeleteRoom = async (req, res) => {
  const { roomCode } = req.params;
  try {
    await Room.deleteOne({ roomCode: roomCode.toUpperCase() });
    res.json({ message: `Room ${roomCode} deleted from database` });
  } catch (error) {
    console.error('Admin delete room error:', error);
    res.status(500).json({ message: 'Server error deleting room' });
  }
};
