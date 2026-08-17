import { Router } from 'express';
import { paymentController } from './paymentController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.post('/order', authenticateToken, paymentController.createOrder);
router.post('/verify', authenticateToken, paymentController.verifyPayment);
router.get('/transactions', authenticateToken, paymentController.getTransactions);

export default router;
