import { Router } from 'express';
import { authController } from './authController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authenticateToken, authController.me);

export default router;
