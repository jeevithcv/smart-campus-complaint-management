import { Router } from 'express';
import { forgotPassword, login, me, register, resetPassword, updateProfile } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { createRateLimit } from '../middleware/rateLimit.js';

const router = Router();
router.post('/register', createRateLimit({ windowMs: 60 * 60 * 1000, limit: 5, message: 'Too many registration attempts. Please try again later.' }), register);
router.post('/login', createRateLimit({ windowMs: 15 * 60 * 1000, limit: 10, message: 'Too many login attempts. Please try again later.' }), login);
router.post('/forgot-password', createRateLimit({ windowMs: 60 * 60 * 1000, limit: 5, message: 'Too many password-reset requests. Please try again later.' }), forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticate, me);
router.patch('/profile', authenticate, updateProfile);

export default router;
