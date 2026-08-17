import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BookingEntity, DisputeEntity, RefundEntity } from '../../db/schema';
import { auditService } from '../audit/auditService';

export const disputeController = {
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId, reason, description, evidenceImages } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.farmerId !== user.id && booking.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Permission denied.');
      }

      const againstId = user.role === 'FARMER' ? booking.ownerId : booking.farmerId;
      const againstName = user.role === 'FARMER' ? booking.ownerName : booking.farmerName;

      const disputeId = `disp-${Date.now()}`;
      const dispute: DisputeEntity = {
        id: disputeId,
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        raisedById: user.id,
        raisedByName: user.name,
        raisedByRole: user.role,
        againstId,
        againstName,
        reason,
        description,
        evidenceImages: evidenceImages || [],
        status: 'OPEN',
        createdAt: new Date().toISOString()
      };

      db.create('disputes', dispute);

      db.update('bookings', booking.id, {
        status: 'DISPUTED'
      });

      // Notify admin
      const admins = db.find('users', u => u.role === 'ADMIN');
      admins.forEach(admin => {
        db.create('notifications', {
          id: `notif-${Date.now()}-${admin.id}`,
          userId: admin.id,
          title: 'New Rental Dispute Filed',
          message: `Dispute filed on booking #${booking.bookingNumber} (${reason}). State arbitration requested.`,
          type: 'DISPUTE',
          referenceId: disputeId,
          link: '/admin/disputes',
          isRead: false,
          createdAt: new Date().toISOString()
        });
      });

      auditService.log({
        actor: user,
        action: 'DISPUTE_FILED',
        entity: 'Dispute',
        entityId: disputeId,
        newValue: { bookingNumber: booking.bookingNumber, reason }
      });

      res.status(201).json({
        success: true,
        data: { dispute }
      });
    } catch (err) {
      next(err);
    }
  },

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      let disputes: DisputeEntity[] = [];

      if (user.role === 'ADMIN') {
        disputes = db.find('disputes');
      } else {
        disputes = db.find('disputes', (d: DisputeEntity) => d.raisedById === user.id || d.againstId === user.id);
      }

      disputes.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { disputes }
      });
    } catch (err) {
      next(err);
    }
  },

  async resolve(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { resolution, adminNotes, refundAmount, status = 'RESOLVED' } = req.body;

      const dispute = db.findById('disputes', id);
      if (!dispute) {
        throw new ApiError(404, 'NOT_FOUND', 'Dispute not found.');
      }

      const updatedDispute = db.update('disputes', id, {
        status,
        resolution,
        adminNotes,
        refundAmount: refundAmount || 0,
        resolvedBy: user.name,
        resolvedAt: new Date().toISOString()
      });

      if (refundAmount && refundAmount > 0) {
        const refund: RefundEntity = {
          id: `ref-${Date.now()}`,
          bookingId: dispute.bookingId,
          paymentId: `pay-${dispute.bookingId}`,
          amount: refundAmount,
          reason: `Dispute resolution #${dispute.bookingNumber}`,
          status: 'PROCESSED',
          processedAt: new Date().toISOString(),
          createdAt: new Date().toISOString()
        };
        db.create('refunds', refund);
      }

      // Notify parties
      db.create('notifications', {
        id: `notif-${Date.now()}-f`,
        userId: dispute.raisedById,
        title: 'Dispute Arbitration Completed',
        message: `Your dispute for #${dispute.bookingNumber} has been resolved by agricultural arbitration: ${resolution}`,
        type: 'DISPUTE',
        referenceId: dispute.id,
        link: '/farmer/disputes',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: user,
        action: 'DISPUTE_RESOLVED',
        entity: 'Dispute',
        entityId: id,
        newValue: { resolution, refundAmount }
      });

      res.json({
        success: true,
        data: { dispute: updatedDispute }
      });
    } catch (err) {
      next(err);
    }
  }
};
