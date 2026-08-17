import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { AuthenticatedRequest } from '../../middleware/auth';
import { NotificationEntity } from '../../db/schema';

export const notificationController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const notifications = db.find('notifications', (n: NotificationEntity) => n.userId === user.id);
      notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { notifications }
      });
    } catch (err) {
      next(err);
    }
  },

  async markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;

      const notif = db.findById('notifications', id);
      if (notif && notif.userId === user.id) {
        db.update('notifications', id, { isRead: true });
      }

      res.json({
        success: true,
        data: { message: 'Marked as read.' }
      });
    } catch (err) {
      next(err);
    }
  },

  async markAllAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const list = db.find('notifications', (n: NotificationEntity) => n.userId === user.id && !n.isRead);
      list.forEach(n => {
        db.update('notifications', n.id, { isRead: true });
      });

      res.json({
        success: true,
        data: { message: 'All notifications marked as read.' }
      });
    } catch (err) {
      next(err);
    }
  }
};
