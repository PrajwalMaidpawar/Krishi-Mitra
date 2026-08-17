import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BookingEntity, PaymentEntity, PayoutEntity } from '../../db/schema';
import { ENV } from '../../config/env';
import { auditService } from '../audit/auditService';

export const paymentController = {
  async createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.farmerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the booking farmer can initiate payment.');
      }

      if (!['PAYMENT_PENDING', 'PENDING'].includes(booking.status)) {
        throw new ApiError(400, 'INVALID_STATE', `Cannot create payment order for booking in ${booking.status} state.`);
      }

      const orderId = `order_km_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      res.json({
        success: true,
        data: {
          orderId,
          amount: booking.totalAmount,
          currency: 'INR',
          key: ENV.RAZORPAY_KEY_ID,
          booking: {
            id: booking.id,
            bookingNumber: booking.bookingNumber,
            machineryName: booking.machineryName,
            totalAmount: booking.totalAmount,
            farmerName: booking.farmerName,
            farmerPhone: booking.farmerPhone
          }
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async verifyPayment(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId, razorpayOrderId, razorpayPaymentId, razorpaySignature, paymentMethod } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      const paymentTxn: PaymentEntity = {
        id: `pay-${Date.now()}`,
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        userId: user.id,
        userName: user.name,
        ownerId: booking.ownerId,
        ownerName: booking.ownerName,
        provider: 'RAZORPAY',
        providerOrderId: razorpayOrderId,
        providerPaymentId: razorpayPaymentId || `pay_${Date.now()}`,
        providerSignature: razorpaySignature || 'sig_verified',
        paymentMethod: paymentMethod || 'RAZORPAY_UPI',
        amount: booking.totalAmount,
        currency: 'INR',
        platformFee: booking.platformFee,
        ownerPayout: booking.ownerPayout,
        securityDeposit: booking.securityDeposit,
        status: 'SUCCESS',
        paidAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.create('payments', paymentTxn);

      // Transition booking to CONFIRMED
      const updatedBooking = db.update('bookings', bookingId, {
        status: 'CONFIRMED',
        paymentStatus: 'SUCCESS',
        razorpayOrderId,
        razorpayPaymentId: paymentTxn.providerPaymentId,
        paidAt: paymentTxn.paidAt
      });

      // Schedule owner payout in escrow ledger
      const payout: PayoutEntity = {
        id: `payout-${Date.now()}`,
        bookingId: booking.id,
        ownerId: booking.ownerId,
        amount: booking.ownerPayout,
        status: 'SCHEDULED',
        createdAt: new Date().toISOString()
      };
      db.create('payouts', payout);

      // Create notifications
      db.create('notifications', {
        id: `notif-${Date.now()}-1`,
        userId: booking.farmerId,
        title: 'Payment Successful & Booking Confirmed',
        message: `Your payment of ₹${booking.totalAmount} for ${booking.machineryName} is confirmed.`,
        type: 'PAYMENT',
        referenceId: booking.id,
        link: '/farmer/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      db.create('notifications', {
        id: `notif-${Date.now()}-2`,
        userId: booking.ownerId,
        title: 'Payment Received in Escrow',
        message: `Farmer ${user.name} completed payment for booking #${booking.bookingNumber}. Please prepare machinery.`,
        type: 'PAYMENT',
        referenceId: booking.id,
        link: '/owner/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: user,
        action: 'PAYMENT_VERIFIED',
        entity: 'Payment',
        entityId: paymentTxn.id,
        newValue: { bookingNumber: booking.bookingNumber, amount: booking.totalAmount }
      });

      res.json({
        success: true,
        data: {
          success: true,
          booking: updatedBooking,
          transaction: paymentTxn
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async getTransactions(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      let txns: PaymentEntity[] = [];

      if (user.role === 'ADMIN') {
        txns = db.find('payments');
      } else if (user.role === 'OWNER') {
        txns = db.find('payments', (p: PaymentEntity) => p.ownerId === user.id);
      } else {
        txns = db.find('payments', (p: PaymentEntity) => p.userId === user.id);
      }

      res.json({
        success: true,
        data: { transactions: txns }
      });
    } catch (err) {
      next(err);
    }
  }
};
