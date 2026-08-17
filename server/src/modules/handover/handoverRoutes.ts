import { Router } from 'express';
import { handoverController } from './handoverController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.post('/initiate', authenticateToken, handoverController.initiate);
router.post('/confirm', authenticateToken, handoverController.confirm);

export default router;
