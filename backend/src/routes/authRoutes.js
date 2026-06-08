import express from 'express';
import { registerUser, loginUser, getUserProfile, updateAvatar } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/profile', protect, getUserProfile);
router.put('/avatar', protect, updateAvatar);

export default router;
