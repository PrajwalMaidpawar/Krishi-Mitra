import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { BookingEntity, ReviewEntity, MachineryEntity } from '../../db/schema';

export const reviewController = {
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { bookingId, rating, communicationRating, reliabilityRating, conditionRating, comment, reviewText } = req.body;

      const booking = db.findById('bookings', bookingId);
      if (!booking) {
        throw new ApiError(404, 'NOT_FOUND', 'Booking not found.');
      }

      if (booking.status !== 'COMPLETED') {
        throw new ApiError(400, 'INVALID_STATE', 'Reviews can only be submitted for COMPLETED rentals.');
      }

      const existing = db.findOne('reviews', (r: ReviewEntity) => r.bookingId === bookingId && r.reviewerId === user.id);
      if (existing) {
        throw new ApiError(409, 'DUPLICATE_REVIEW', 'You have already reviewed this booking.');
      }

      const reviewedUserId = user.id === booking.farmerId ? booking.ownerId : booking.farmerId;
      const reviewedUserName = user.id === booking.farmerId ? booking.ownerName : booking.farmerName;

      const review: ReviewEntity = {
        id: `rev-${Date.now()}`,
        bookingId: booking.id,
        bookingNumber: booking.bookingNumber,
        reviewerId: user.id,
        reviewerName: user.name,
        reviewerRole: user.role,
        reviewedUserId,
        reviewedUserName,
        machineryId: booking.machineryId,
        machineryName: booking.machineryName,
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        communicationRating: communicationRating || rating,
        reliabilityRating: reliabilityRating || rating,
        conditionRating: conditionRating || rating,
        comment: comment || reviewText || 'Smooth rental experience with reliable machinery.',
        createdAt: new Date().toISOString()
      };

      db.create('reviews', review);

      // Recalculate average rating on machinery
      const allMachineryReviews = db.find('reviews', (r: ReviewEntity) => r.machineryId === booking.machineryId);
      const avg = allMachineryReviews.reduce((acc, r) => acc + r.rating, 0) / allMachineryReviews.length;

      db.update('machinery', booking.machineryId, {
        averageRating: Math.round(avg * 10) / 10,
        totalReviews: allMachineryReviews.length
      });

      res.status(201).json({
        success: true,
        data: { review }
      });
    } catch (err) {
      next(err);
    }
  },

  async getByMachinery(req: Request, res: Response, next: NextFunction) {
    try {
      const { machineryId } = req.params;
      const reviews = db.find('reviews', (r: ReviewEntity) => r.machineryId === machineryId);
      reviews.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { reviews }
      });
    } catch (err) {
      next(err);
    }
  }
};
