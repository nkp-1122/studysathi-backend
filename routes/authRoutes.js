import express from 'express';
import {
  getUsers,
  loginUser,
  registerUser,
  requestPasswordResetCode,
  resetPasswordWithCode,
} from '../controllers/authController.js';
import protect, { adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.post('/forgot-password/request-code', requestPasswordResetCode);
router.post('/forgot-password/reset', resetPasswordWithCode);
router.get('/users', protect, adminOnly, getUsers);

export default router;
