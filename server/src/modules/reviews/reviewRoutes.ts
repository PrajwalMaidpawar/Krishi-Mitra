import { Router } from 'express';
import { reviewController } from './reviewController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.post('/', authenticateToken, reviewController.create);
router.get('/machinery/:machineryId', reviewController.getByMachinery);

export default router;
