import { Router } from 'express';
import { bookingController } from './bookingController';
import { authenticateToken } from '../../middleware/auth';

const router = Router();

router.post('/quote', bookingController.calculateQuote);

// Protected routes
router.post('/', authenticateToken, bookingController.create);
router.get('/farmer-bookings', authenticateToken, bookingController.getFarmerBookings);
router.get('/owner-bookings', authenticateToken, bookingController.getOwnerBookings);
router.get('/:id', authenticateToken, bookingController.getById);
router.patch('/:id/accept', authenticateToken, bookingController.accept);
router.patch('/:id/reject', authenticateToken, bookingController.reject);
router.patch('/:id/cancel', authenticateToken, bookingController.cancel);

export default router;
