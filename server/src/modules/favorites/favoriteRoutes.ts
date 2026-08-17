import { Router } from 'express';
import { favoriteController } from './favoriteController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.get('/', authenticateToken, favoriteController.getFavorites);
router.post('/toggle', authenticateToken, favoriteController.toggleFavorite);

export default router;
