import express, { Request, Response } from 'express';
import cors from 'cors';
import { ENV } from './config/env';
import { errorHandler } from './middleware/errorHandler';

// Import route modules
import authRoutes from './modules/auth/authRoutes';
import machineryRoutes from './modules/machinery/machineryRoutes';
import bookingRoutes from './modules/bookings/bookingRoutes';
import paymentRoutes from './modules/payments/paymentRoutes';
import handoverRoutes from './modules/handover/handoverRoutes';
import returnRoutes from './modules/returns/returnRoutes';
import disputeRoutes from './modules/disputes/disputeRoutes';
import reviewRoutes from './modules/reviews/reviewRoutes';
import chatRoutes from './modules/chat/chatRoutes';
import notificationRoutes from './modules/notifications/notificationRoutes';
import adminRoutes from './modules/admin/adminRoutes';
import favoriteRoutes from './modules/favorites/favoriteRoutes';
import demandRoutes from './modules/demand/demandRoutes';

export const app = express();

// Global Middleware
app.use(cors({
  origin: ENV.CORS_ORIGIN === '*' ? true : ENV.CORS_ORIGIN,
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    platform: 'Krishi Mitra API Engine',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/machinery', machineryRoutes);
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/payments', paymentRoutes);
app.use('/api/v1/handover', handoverRoutes);
app.use('/api/v1/returns', returnRoutes);
app.use('/api/v1/disputes', disputeRoutes);
app.use('/api/v1/reviews', reviewRoutes);
app.use('/api/v1/chat', chatRoutes);
app.use('/api/conversations', chatRoutes);
app.use('/api/messages', chatRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/favorites', favoriteRoutes);
app.use('/api/v1/demand', demandRoutes);

// Fallback for unhandled API routes
app.use('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: 'The requested API endpoint does not exist.'
    }
  });
});

// Centralized error handling
app.use(errorHandler);
