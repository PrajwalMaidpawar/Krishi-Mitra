import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BookingEntity, ReturnEntity, PayoutEntity } from '../../db/schema';
import { auditService } from '../audit/auditService';

export const returnController = {
  async requestReturn(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.farmerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the renting farmer can request return.');
      }

      const updated = db.update('bookings', bookingId, {
        status: 'RETURN_REQUESTED'
      });

      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: booking.ownerId,
        title: 'Machinery Return Requested',
        message: `Farmer ${user.name} has completed work with ${booking.machineryName} and requested return inspection.`,
        type: 'BOOKING',
        referenceId: bookingId,
        link: '/owner/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      res.json({
        success: true,
        data: { booking: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async completeInspection(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId, condition, fuelLevelPercentage, engineHours, damageFound, damageNotes, depositDeductionAmount, images } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the machinery owner can complete return inspection.');
      }

      const returnRecord: ReturnEntity = {
        id: `ret-${Date.now()}`,
        bookingId,
        returnTime: new Date().toISOString(),
        fuelLevelPercentage: fuelLevelPercentage || 100,
        engineHours: engineHours || 135,
        condition: condition || 'EXCELLENT',
        damageFound: Boolean(damageFound),
        damageNotes: damageNotes || 'No damage observed, machinery returned in standard condition.',
        images: images || [],
        depositDeductionAmount: depositDeductionAmount || 0,
        farmerConfirmed: true,
        ownerConfirmed: true,
        confirmedAt: new Date().toISOString(),
        createdAt: new Date().toISOString()
      };

      db.create('returns', returnRecord);

      // Release owner payout
      const payout = db.findOne('payouts', (p: PayoutEntity) => p.bookingId === bookingId);
      if (payout) {
        db.update('payouts', payout.id, {
          status: 'PAID',
          paidAt: new Date().toISOString(),
          providerReference: `bank_tr_${Date.now()}`
        });
      }

      // Transition booking to COMPLETED
      const updatedBooking = db.update('bookings', bookingId, {
        status: 'COMPLETED'
      });

      // Increment machinery rental count
      const machinery = db.findById('machinery', booking.machineryId);
      if (machinery) {
        db.update('machinery', machinery.id, {
          totalRentals: (machinery.totalRentals || 0) + 1
        });
      }

      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: booking.farmerId,
        title: 'Rental Completed & Security Deposit Released',
        message: `Your rental of ${booking.machineryName} has completed inspection successfully. Please leave a review!`,
        type: 'BOOKING',
        referenceId: bookingId,
        link: '/farmer/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: user,
        action: 'RENTAL_COMPLETED',
        entity: 'Booking',
        entityId: bookingId,
        newValue: { status: 'COMPLETED', damageFound }
      });

      res.json({
        success: true,
        data: {
          booking: updatedBooking,
          returnRecord
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
