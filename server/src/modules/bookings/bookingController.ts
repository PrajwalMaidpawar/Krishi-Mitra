import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BookingEntity, MachineryEntity, UserEntity, NotificationEntity } from '../../db/schema';
import { PLATFORM_CONFIG } from '../../config/constants';
import { auditService } from '../audit/auditService';

function calculateDays(startDate: string, endDate: string): number {
  const start = new Date(startDate).getTime();
  const end = new Date(endDate).getTime();
  const diffTime = Math.abs(end - start);
  return Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1);
}

export const bookingController = {
  async calculateQuote(req: Request, res: Response, next: NextFunction) {
    try {
      const { machineryId, startDate, endDate, driverIncluded, deliveryIncluded } = req.body;
      const machinery = db.findById('machinery', machineryId);
      if (!machinery) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      const durationDays = calculateDays(startDate, endDate);
      const baseAmount = durationDays * machinery.dailyRate;
      const driverAmount = driverIncluded && machinery.driverAvailable ? durationDays * machinery.driverCostPerDay : 0;
      const deliveryAmount = deliveryIncluded && machinery.deliveryAvailable ? 500 : 0;
      const platformFee = Math.round(baseAmount * PLATFORM_CONFIG.COMMISSION_PERCENTAGE);
      const securityDeposit = machinery.securityDeposit || 0;
      const totalAmount = baseAmount + driverAmount + deliveryAmount + platformFee;
      const ownerPayout = baseAmount + driverAmount + deliveryAmount;

      res.json({
        success: true,
        data: {
          durationDays,
          pricePerDay: machinery.dailyRate,
          baseAmount,
          driverAmount,
          deliveryAmount,
          platformFee,
          securityDeposit,
          totalAmount,
          ownerPayout
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { machineryId, startDate, endDate, driverIncluded, deliveryIncluded, pickupAddress, farmerNotes } = req.body;

      const machinery = db.findById('machinery', machineryId);
      if (!machinery) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      if (machinery.ownerId === user.id) {
        throw new ApiError(400, 'INVALID_BOOKING', 'Owners cannot book their own machinery.');
      }

      // Check double-booking conflicts
      const start = new Date(startDate).getTime();
      const end = new Date(endDate).getTime();
      const conflicting = db.find('bookings', (b: BookingEntity) => {
        if (b.machineryId !== machineryId) return false;
        if (!['CONFIRMED', 'ACTIVE', 'HANDOVER_PENDING', 'PAYMENT_PENDING'].includes(b.status)) return false;
        const bStart = new Date(b.startDate).getTime();
        const bEnd = new Date(b.endDate).getTime();
        return Math.max(start, bStart) <= Math.min(end, bEnd);
      });

      if (conflicting.length > 0) {
        throw new ApiError(409, 'DATE_CONFLICT', 'Machinery is already booked or pending payment for selected dates.');
      }

      const owner = db.findById('users', machinery.ownerId);
      const durationDays = calculateDays(startDate, endDate);
      const baseAmount = durationDays * machinery.dailyRate;
      const driverAmount = driverIncluded && machinery.driverAvailable ? durationDays * machinery.driverCostPerDay : 0;
      const deliveryAmount = deliveryIncluded && machinery.deliveryAvailable ? 500 : 0;
      const platformFee = Math.round(baseAmount * PLATFORM_CONFIG.COMMISSION_PERCENTAGE);
      const securityDeposit = machinery.securityDeposit || 0;
      const totalAmount = baseAmount + driverAmount + deliveryAmount + platformFee;
      const ownerPayout = baseAmount + driverAmount + deliveryAmount;

      const bookingId = `bk-${Date.now()}`;
      const bookingNumber = `KM-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      const newBooking: BookingEntity = {
        id: bookingId,
        bookingNumber,
        farmerId: user.id,
        farmerName: user.name,
        farmerPhone: user.phone,
        farmerEmail: user.email,
        farmerLocation: pickupAddress || 'Kalmeshwar, Nagpur',
        ownerId: machinery.ownerId,
        ownerName: owner?.name || 'Equipment Owner',
        ownerPhone: owner?.phone || '+91 94228 11223',
        machineryId: machinery.id,
        machineryName: machinery.name,
        machineryImage: machinery.images[0],
        categoryId: machinery.categoryId,
        categoryName: machinery.categoryName,
        startDate,
        endDate,
        durationDays,
        pricePerDay: machinery.dailyRate,
        baseAmount,
        driverIncluded: Boolean(driverIncluded),
        driverAmount,
        deliveryIncluded: Boolean(deliveryIncluded),
        deliveryAmount,
        platformFee,
        securityDeposit,
        discount: 0,
        tax: 0,
        totalAmount,
        ownerPayout,
        status: 'PENDING',
        paymentStatus: 'PENDING',
        pickupAddress: pickupAddress || 'Farm Gate',
        farmerNotes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.create('bookings', newBooking);

      // Notify owner
      const notif: NotificationEntity = {
        id: `notif-${Date.now()}`,
        userId: machinery.ownerId,
        title: 'New Booking Request Received',
        message: `${user.name} requested to rent ${machinery.name} from ${startDate} to ${endDate}.`,
        type: 'BOOKING',
        referenceId: bookingId,
        link: '/owner/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      };
      db.create('notifications', notif);

      auditService.log({
        actor: user,
        action: 'BOOKING_CREATED',
        entity: 'Booking',
        entityId: bookingId,
        newValue: { bookingNumber, totalAmount, status: 'PENDING' }
      });

      res.status(201).json({
        success: true,
        data: { booking: newBooking }
      });
    } catch (err) {
      next(err);
    }
  },

  async getFarmerBookings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const bookings = db.find('bookings', (b: BookingEntity) => b.farmerId === user.id);
      bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { bookings }
      });
    } catch (err) {
      next(err);
    }
  },

  async getOwnerBookings(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const bookings = db.find('bookings', (b: BookingEntity) => b.ownerId === user.id);
      bookings.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { bookings }
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const booking = db.findById('bookings', id);

      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.farmerId !== user.id && booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Access denied. You are not a party to this booking.');
      }

      res.json({
        success: true,
        data: { booking }
      });
    } catch (err) {
      next(err);
    }
  },

  async accept(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { notes } = req.body;

      const booking = db.findById('bookings', id);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the machinery owner can accept this booking.');
      }

      if (booking.status !== 'PENDING') {
        throw new ApiError(400, 'INVALID_STATE', `Cannot accept booking in ${booking.status} state.`);
      }

      const updated = db.update('bookings', id, {
        status: 'PAYMENT_PENDING',
        ownerNotes: notes
      });

      // Notify farmer
      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: booking.farmerId,
        title: 'Booking Accepted! Please Proceed to Pay',
        message: `Owner ${user.name} accepted your booking for ${booking.machineryName}. Complete payment to confirm.`,
        type: 'BOOKING',
        referenceId: id,
        link: '/farmer/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: user,
        action: 'BOOKING_ACCEPTED',
        entity: 'Booking',
        entityId: id,
        previousValue: { status: 'PENDING' },
        newValue: { status: 'PAYMENT_PENDING' }
      });

      res.json({
        success: true,
        data: { booking: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async reject(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { reason } = req.body;

      const booking = db.findById('bookings', id);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the machinery owner can reject this booking.');
      }

      const updated = db.update('bookings', id, {
        status: 'REJECTED',
        rejectionReason: reason || 'Machinery unavailable'
      });

      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: booking.farmerId,
        title: 'Booking Request Declined',
        message: `Your booking for ${booking.machineryName} was declined: ${reason || 'Machinery unavailable'}.`,
        type: 'BOOKING',
        referenceId: id,
        link: '/farmer/bookings',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: user,
        action: 'BOOKING_REJECTED',
        entity: 'Booking',
        entityId: id,
        newValue: { status: 'REJECTED', reason }
      });

      res.json({
        success: true,
        data: { booking: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async cancel(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { reason } = req.body;

      const booking = db.findById('bookings', id);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.farmerId !== user.id && booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Permission denied.');
      }

      if (!['PENDING', 'PAYMENT_PENDING', 'CONFIRMED'].includes(booking.status)) {
        throw new ApiError(400, 'INVALID_STATE', `Cannot cancel booking in ${booking.status} state.`);
      }

      const updated = db.update('bookings', id, {
        status: 'CANCELLED',
        cancellationReason: reason || 'Cancelled by user'
      });

      auditService.log({
        actor: user,
        action: 'BOOKING_CANCELLED',
        entity: 'Booking',
        entityId: id,
        newValue: { status: 'CANCELLED', reason }
      });

      res.json({
        success: true,
        data: { booking: updated }
      });
    } catch (err) {
      next(err);
    }
  }
};
