import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { AuthenticatedRequest } from '../../middleware/auth';

export const favoriteController = {
  async getFavorites(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const userDoc = db.findById('users', user.id);
      const favoriteIds: string[] = (userDoc as any)?.favoriteEquipmentIds || [];

      const machineryList = favoriteIds
        .map((id: string) => db.findById('machinery', id))
        .filter(Boolean);

      res.json({
        success: true,
        data: {
          favoriteIds,
          machinery: machineryList
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async toggleFavorite(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { machineryId } = req.body;

      const userDoc = db.findById('users', user.id);
      let favoriteIds: string[] = [...((userDoc as any)?.favoriteEquipmentIds || [])];

      const idx = favoriteIds.indexOf(machineryId);
      let isFavorite = false;
      if (idx >= 0) {
        favoriteIds.splice(idx, 1);
        isFavorite = false;
      } else {
        favoriteIds.push(machineryId);
        isFavorite = true;
      }

      db.update('users', user.id, { favoriteEquipmentIds: favoriteIds });

      res.json({
        success: true,
        data: {
          isFavorite,
          favoriteIds
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
