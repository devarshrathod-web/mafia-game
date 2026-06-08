import express from 'express';
import { getAllUsers, banUser, unbanUser, getSystemStats, adminDeleteRoom } from '../controllers/adminController.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);
router.use(admin); // Restrict all these endpoints to Admins only

router.get('/users', getAllUsers);
router.post('/users/:id/ban', banUser);
router.post('/users/:id/unban', unbanUser);
router.get('/stats', getSystemStats);
router.delete('/rooms/:roomCode', adminDeleteRoom);

export default router;
