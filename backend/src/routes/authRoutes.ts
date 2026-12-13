import { Router } from 'express';
import { getMe, login, register } from '../controllers/authController';
import { protect } from '../middleware/auth';
import { loginLimiter, registerLimiter } from '../middleware/rateLimit';

const router = Router();

router.post('/register', registerLimiter, register);
router.post('/login', loginLimiter, login);
router.get('/me', protect, getMe);

export default router;
