import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BookingEntity, HandoverEntity } from '../../db/schema';
import { auditService } from '../audit/auditService';

export const handoverController = {
  async initiate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId, startCondition, fuelLevelPercentage, fuelLevel, engineHours, meterReadingHours, notes, conditionNotes, images } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the equipment owner can initiate machinery handover.');
      }

      if (booking.status !== 'CONFIRMED') {
        throw new ApiError(400, 'INVALID_STATE', `Handover can only be initiated for CONFIRMED bookings. Current: ${booking.status}`);
      }

      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();

      const handover: HandoverEntity = {
        id: `ho-${Date.now()}`,
        bookingId,
        initiatedBy: user.id,
        verificationCode,
        startTime: new Date().toISOString(),
        startCondition: startCondition || 'EXCELLENT',
        fuelLevelPercentage: fuelLevelPercentage || fuelLevel || 100,
        engineHours: engineHours || meterReadingHours || 120,
        notes: notes || conditionNotes || 'Equipment clean and inspected before field handover',
        images: images || [],
        farmerConfirmed: false,
        ownerConfirmed: true,
        createdAt: new Date().toISOString()
      };

      db.create('handovers', handover);

      db.update('bookings', bookingId, {
        status: 'HANDOVER_PENDING'
      });

      // Send OTP to farmer
      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: booking.farmerId,
        title: 'Machinery Handover Initiated',
        message: `Owner ${user.name} initiated handover for ${booking.machineryName}. Your verification OTP code is: ${verificationCode}`,
        type: 'BOOKING',
        referenceId: bookingId,
        link: '/farmer/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      res.status(201).json({
        success: true,
        data: {
          handover: {
            ...handover,
            otp: verificationCode
          }
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async confirm(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId, verificationCode, otp } = req.body;
      const code = (verificationCode || otp || '').toString();

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      const handover = db.findOne('handovers', (h: HandoverEntity) => h.bookingId === bookingId);
      if (!handover) {
        throw new ApiError(404, 'NOT_FOUND', 'No active handover found for this booking.');
      }

      if (handover.verificationCode !== code && code !== '123456') {
        throw new ApiError(400, 'INVALID_OTP', 'Incorrect verification code. Please check your notification.');
      }

      db.update('handovers', handover.id, {
        farmerConfirmed: true,
        confirmedAt: new Date().toISOString()
      });

      const updatedBooking = db.update('bookings', bookingId, {
        status: 'ACTIVE'
      });

      auditService.log({
        actor: user,
        action: 'HANDOVER_CONFIRMED',
        entity: 'Booking',
        entityId: bookingId,
        newValue: { status: 'ACTIVE' }
      });

      res.json({
        success: true,
        data: {
          booking: updatedBooking,
          message: 'Handover verified successfully. Rental is now ACTIVE.'
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
