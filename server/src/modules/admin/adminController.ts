import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { UserEntity, MachineryEntity, BookingEntity, PaymentEntity, AuditLogEntity } from '../../db/schema';
import { auditService } from '../audit/auditService';

export const adminController = {
  async getDashboardStats(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const users = db.find('users');
      const machinery = db.find('machinery');
      const bookings = db.find('bookings');
      const payments = db.find('payments');

      const successfulPayments = payments.filter((p: PaymentEntity) => p.status === 'SUCCESS');
      const totalGMV = successfulPayments.reduce((acc: number, p: PaymentEntity) => acc + p.amount, 0);
      const platformRevenue = successfulPayments.reduce((acc: number, p: PaymentEntity) => acc + (p.platformFee || 0), 0);

      const activeRentals = bookings.filter((b: BookingEntity) => b.status === 'ACTIVE').length;
      const pendingApprovals = machinery.filter((m: MachineryEntity) => m.verificationStatus === 'PENDING').length;

      res.json({
        success: true,
        data: {
          totalGMV,
          platformRevenue,
          totalUsers: users.length,
          totalFarmers: users.filter((u: UserEntity) => u.role === 'FARMER').length,
          totalOwners: users.filter((u: UserEntity) => u.role === 'OWNER').length,
          totalMachinery: machinery.length,
          pendingMachineryApprovals: pendingApprovals,
          totalBookings: bookings.length,
          activeRentals,
          completedRentals: bookings.filter((b: BookingEntity) => b.status === 'COMPLETED').length,
          openDisputes: db.find('disputes', d => d.status === 'OPEN').length
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async getAllUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const users = db.find('users').map((u: UserEntity) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        status: u.status,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
        lastLoginAt: u.lastLoginAt
      }));

      res.json({
        success: true,
        data: { users }
      });
    } catch (err) {
      next(err);
    }
  },

  async updateUserStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const admin = req.user!;
      const { id } = req.params;
      const { status } = req.body;

      const user = db.findById('users', id);
      if (!user) {
        throw new ApiError(404, 'NOT_FOUND', 'User not found.');
      }

      const updated = db.update('users', id, { status });

      auditService.log({
        actor: admin,
        action: 'USER_STATUS_UPDATED',
        entity: 'User',
        entityId: id,
        previousValue: { status: user.status },
        newValue: { status }
      });

      res.json({
        success: true,
        data: { user: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async approveMachinery(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const admin = req.user!;
      const { id } = req.params;

      const machinery = db.findById('machinery', id);
      if (!machinery) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      const updated = db.update('machinery', id, {
        verificationStatus: 'APPROVED',
        rejectionReason: undefined
      });

      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: machinery.ownerId,
        title: 'Machinery Approved for Listing',
        message: `Your machinery "${machinery.name}" has been approved by agriculture moderation and is now public!`,
        type: 'EQUIPMENT',
        referenceId: id,
        link: `/equipment/${id}`,
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: admin,
        action: 'MACHINERY_APPROVED',
        entity: 'Machinery',
        entityId: id,
        newValue: { verificationStatus: 'APPROVED' }
      });

      res.json({
        success: true,
        data: { machinery: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async rejectMachinery(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const admin = req.user!;
      const { id } = req.params;
      const { reason } = req.body;

      const machinery = db.findById('machinery', id);
      if (!machinery) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      const updated = db.update('machinery', id, {
        verificationStatus: 'REJECTED',
        rejectionReason: reason || 'Documentation incomplete'
      });

      db.create('notifications', {
        id: `notif-${Date.now()}`,
        userId: machinery.ownerId,
        title: 'Machinery Listing Rejected',
        message: `Your listing for "${machinery.name}" was declined: ${reason || 'Incomplete registration details'}.`,
        type: 'EQUIPMENT',
        referenceId: id,
        link: '/owner/equipment',
        isRead: false,
        createdAt: new Date().toISOString()
      });

      auditService.log({
        actor: admin,
        action: 'MACHINERY_REJECTED',
        entity: 'Machinery',
        entityId: id,
        newValue: { verificationStatus: 'REJECTED', reason }
      });

      res.json({
        success: true,
        data: { machinery: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async getAuditLogs(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const logs = db.find('auditLogs');
      logs.sort((a: AuditLogEntity, b: AuditLogEntity) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { logs: logs.slice(0, 100) }
      });
    } catch (err) {
      next(err);
    }
  }
};
