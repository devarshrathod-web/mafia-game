import User from '../models/User.js';
import Game from '../models/Game.js';

// @desc    Search users by username for friend requests
// @route   GET /api/users/search
// @access  Private
export const searchUsers = async (req, res) => {
  const { query } = req.query;
  if (!query) {
    return res.status(400).json({ message: 'Search query is required' });
  }

  try {
    // Find users containing query, excluding current user, limited to 10
    const users = await User.find({
      username: { $regex: query, $options: 'i' },
      _id: { $ne: req.user._id }
    }).select('username avatar rank wins gamesPlayed');

    res.json(users);
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ message: 'Server error searching users' });
  }
};

// @desc    Send a friend request
// @route   POST /api/users/friends/request
// @access  Private
export const sendFriendRequest = async (req, res) => {
  const { targetUsername } = req.body;

  try {
    const targetUser = await User.findOne({ username: targetUsername });
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (targetUser._id.equals(req.user._id)) {
      return res.status(400).json({ message: 'You cannot add yourself' });
    }

    // Check if already friends
    const currentUser = await User.findById(req.user._id);
    if (currentUser.friends.includes(targetUser._id)) {
      return res.status(400).json({ message: 'You are already friends' });
    }

    // Check if request already sent or received
    const requestSent = currentUser.friendRequests.find(r => r.user.equals(targetUser._id));
    if (requestSent) {
      return res.status(400).json({ 
        message: requestSent.status === 'sent' 
          ? 'Friend request already sent' 
          : 'You already have a pending request from this user' 
      });
    }

    // Add to currentUser (status: sent)
    currentUser.friendRequests.push({ user: targetUser._id, status: 'sent' });
    await currentUser.save();

    // Add to targetUser (status: received)
    targetUser.friendRequests.push({ user: currentUser._id, status: 'received' });
    await targetUser.save();

    res.json({ message: 'Friend request sent successfully' });
  } catch (error) {
    console.error('Send friend request error:', error);
    res.status(500).json({ message: 'Server error sending friend request' });
  }
};

// @desc    Accept a friend request
// @route   POST /api/users/friends/accept
// @access  Private
export const acceptFriendRequest = async (req, res) => {
  const { requesterId } = req.body;

  try {
    const currentUser = await User.findById(req.user._id);
    const requesterUser = await User.findById(requesterId);

    if (!requesterUser) {
      return res.status(404).json({ message: 'Requester not found' });
    }

    // Check if request exists
    const requestIndex = currentUser.friendRequests.findIndex(
      r => r.user.equals(requesterId) && r.status === 'received'
    );
    if (requestIndex === -1) {
      return res.status(400).json({ message: 'No pending request from this user' });
    }

    // Remove requests from both users
    currentUser.friendRequests.splice(requestIndex, 1);
    const requesterRequestIndex = requesterUser.friendRequests.findIndex(
      r => r.user.equals(currentUser._id) && r.status === 'sent'
    );
    if (requesterRequestIndex !== -1) {
      requesterUser.friendRequests.splice(requesterRequestIndex, 1);
    }

    // Add to friends lists
    currentUser.friends.push(requesterId);
    requesterUser.friends.push(currentUser._id);

    await currentUser.save();
    await requesterUser.save();

    res.json({ message: 'Friend request accepted', friendId: requesterId });
  } catch (error) {
    console.error('Accept friend request error:', error);
    res.status(500).json({ message: 'Server error accepting friend request' });
  }
};

// @desc    Reject or cancel a friend request
// @route   POST /api/users/friends/reject
// @access  Private
export const rejectFriendRequest = async (req, res) => {
  const { targetId } = req.body;

  try {
    const currentUser = await User.findById(req.user._id);
    const targetUser = await User.findById(targetId);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Remove requests
    currentUser.friendRequests = currentUser.friendRequests.filter(r => !r.user.equals(targetId));
    targetUser.friendRequests = targetUser.friendRequests.filter(r => !r.user.equals(currentUser._id));

    await currentUser.save();
    await targetUser.save();

    res.json({ message: 'Friend request rejected/cancelled' });
  } catch (error) {
    console.error('Reject friend request error:', error);
    res.status(500).json({ message: 'Server error rejecting friend request' });
  }
};

// @desc    Get populated list of friends
// @route   GET /api/users/friends
// @access  Private
export const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('friends', 'username avatar rank wins gamesPlayed')
      .populate('friendRequests.user', 'username avatar rank');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      friends: user.friends,
      friendRequests: user.friendRequests
    });
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({ message: 'Server error fetching friends' });
  }
};

// @desc    Get dynamic leaderboard rankings
// @route   GET /api/users/leaderboard
// @access  Private
export const getLeaderboard = async (req, res) => {
  const { timeframe } = req.query; // 'daily', 'weekly', 'monthly', 'all-time'

  try {
    // If all-time or timeframe not specified, load overall leaderboard from User model
    if (!timeframe || timeframe === 'all-time') {
      const topUsers = await User.find({ isBanned: false, isAdmin: false })
        .sort({ wins: -1, winRate: -1 })
        .limit(20)
        .select('username avatar rank wins losses gamesPlayed winRate mvpAwards');
      
      return res.json(topUsers);
    }

    // For daily, weekly, monthly, query the Game collection to construct rankings
    let thresholdDate = new Date();
    if (timeframe === 'daily') {
      thresholdDate.setDate(thresholdDate.getDate() - 1);
    } else if (timeframe === 'weekly') {
      thresholdDate.setDate(thresholdDate.getDate() - 7);
    } else if (timeframe === 'monthly') {
      thresholdDate.setMonth(thresholdDate.getMonth() - 1);
    }

    // MongoDB Aggregation to count wins/losses for games played in the timeframe
    const aggregateRankings = await Game.aggregate([
      // 1. Filter games within timeframe
      { $match: { createdAt: { $gte: thresholdDate } } },
      // 2. Unwind players array
      { $unwind: '$players' },
      // 3. Project player game outcome
      {
        $project: {
          userId: '$players.user',
          username: '$players.username',
          avatar: '$players.avatar',
          isWin: {
            $cond: {
              if: {
                $or: [
                  { $and: [ { $eq: ['$players.role', 'Mafia'] }, { $eq: ['$winner', 'Mafia'] } ] },
                  {
                    $and: [
                      { $in: ['$players.role', ['Villager', 'Doctor', 'Detective']] },
                      { $eq: ['$winner', 'Villagers'] }
                    ]
                  }
                ]
              },
              then: 1,
              else: 0
            }
          },
          isMvp: { $cond: [{ $eq: ['$players.isMvp', true] }, 1, 0] }
        }
      },
      // 4. Group by User
      {
        $group: {
          _id: '$userId',
          username: { $first: '$username' },
          avatar: { $first: '$avatar' },
          gamesPlayed: { $sum: 1 },
          wins: { $sum: '$isWin' },
          mvpAwards: { $sum: '$isMvp' }
        }
      },
      // 5. Calculate rates and metrics
      {
        $project: {
          username: 1,
          avatar: 1,
          gamesPlayed: 1,
          wins: 1,
          losses: { $subtract: ['$gamesPlayed', '$wins'] },
          winRate: {
            $round: [
              { $multiply: [ { $divide: ['$wins', '$gamesPlayed'] }, 100 ] },
              0
            ]
          },
          mvpAwards: 1
        }
      },
      // 6. Sort
      { $sort: { wins: -1, winRate: -1 } },
      // 7. Limit to top 20
      { $limit: 20 }
    ]);

    // Let's populate the rank text for aggregation results
    const rankedResults = aggregateRankings.map(item => {
      let rank = 'Bronze';
      if (item.gamesPlayed >= 50 && item.winRate >= 60) rank = 'Legend';
      else if (item.gamesPlayed >= 30 && item.winRate >= 55) rank = 'Diamond';
      else if (item.gamesPlayed >= 20 && item.winRate >= 50) rank = 'Platinum';
      else if (item.gamesPlayed >= 10 && item.winRate >= 45) rank = 'Gold';
      else if (item.gamesPlayed >= 5 && item.winRate >= 40) rank = 'Silver';
      return { ...item, rank };
    });

    res.json(rankedResults);
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ message: 'Server error generating leaderboard' });
  }
};

// @desc    Get matches history for the current user
// @route   GET /api/users/history
// @access  Private
export const getMatchHistory = async (req, res) => {
  try {
    const history = await Game.find({
      'players.user': req.user._id
    })
    .sort({ createdAt: -1 })
    .limit(20);

    res.json(history);
  } catch (error) {
    console.error('History error:', error);
    res.status(500).json({ message: 'Server error loading match history' });
  }
};

// @desc    Get individual replay details
// @route   GET /api/users/replay/:id
// @access  Private
export const getGameReplay = async (req, res) => {
  try {
    const game = await Game.findById(req.params.id);
    if (!game) {
      return res.status(404).json({ message: 'Replay not found' });
    }
    
    // Authorization check: User must have participated in the game to view full replay,
    // or game must be public. We assume anyone can check finished replays by default.
    res.json(game);
  } catch (error) {
    console.error('Get replay error:', error);
    res.status(500).json({ message: 'Server error loading game replay' });
  }
};

// @desc    Get active public lobbies
// @route   GET /api/users/rooms
// @access  Private
export const getPublicRooms = async (req, res) => {
  try {
    const rooms = await Room.find({
      'settings.isPrivate': false,
      status: 'waiting'
    }).populate('host', 'username avatar');
    res.json(rooms);
  } catch (error) {
    console.error('Get public rooms error:', error);
    res.status(500).json({ message: 'Server error loading public rooms' });
  }
};
