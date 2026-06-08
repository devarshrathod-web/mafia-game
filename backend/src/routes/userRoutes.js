import express from 'express';
import { 
  searchUsers, 
  sendFriendRequest, 
  acceptFriendRequest, 
  rejectFriendRequest, 
  getFriends, 
  getLeaderboard, 
  getMatchHistory, 
  getGameReplay,
  getPublicRooms
} from '../controllers/userController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect); // Apply JWT protection to all user routes

router.get('/search', searchUsers);
router.post('/friends/request', sendFriendRequest);
router.post('/friends/accept', acceptFriendRequest);
router.post('/friends/reject', rejectFriendRequest);
router.get('/friends', getFriends);
router.get('/leaderboard', getLeaderboard);
router.get('/history', getMatchHistory);
router.get('/replay/:id', getGameReplay);
router.get('/rooms', getPublicRooms);

export default router;
