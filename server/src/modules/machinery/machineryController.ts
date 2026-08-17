import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import { MachineryEntity, BookingEntity, MaintenanceEntity, OwnerEntity } from '../../db/schema';
import { calculateDistanceKm } from '../../utils/geo';
import { auditService } from '../audit/auditService';

export const machineryController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        search,
        category,
        district,
        state,
        minPrice,
        maxPrice,
        condition,
        driverRequired,
        deliveryRequired,
        lat,
        lng,
        radiusKm,
        sortBy,
        page = '1',
        limit = '20'
      } = req.query;

      let items: MachineryEntity[] = db.find('machinery', (m: MachineryEntity) => m.status !== 'INACTIVE');

      // Keyword search
      if (search && typeof search === 'string' && search.trim()) {
        const q = search.toLowerCase().trim();
        items = items.filter(m =>
          m.name.toLowerCase().includes(q) ||
          m.brand.toLowerCase().includes(q) ||
          m.model.toLowerCase().includes(q) ||
          m.categoryName.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q)
        );
      }

      // Category filter
      if (category && typeof category === 'string' && category !== 'ALL') {
        items = items.filter(m => m.categoryId === category || m.categoryName.toLowerCase() === category.toLowerCase());
      }

      // District / State
      if (district && typeof district === 'string') {
        items = items.filter(m => m.district.toLowerCase() === district.toLowerCase());
      }
      if (state && typeof state === 'string') {
        items = items.filter(m => m.state.toLowerCase() === state.toLowerCase());
      }

      // Price range
      if (minPrice) {
        items = items.filter(m => m.dailyRate >= Number(minPrice));
      }
      if (maxPrice) {
        items = items.filter(m => m.dailyRate <= Number(maxPrice));
      }

      // Condition
      if (condition && typeof condition === 'string' && condition !== 'ALL') {
        items = items.filter(m => m.condition === condition);
      }

      // Driver / Delivery options
      if (driverRequired === 'true') {
        items = items.filter(m => m.driverAvailable);
      }
      if (deliveryRequired === 'true') {
        items = items.filter(m => m.deliveryAvailable);
      }

      // Distance calculation if user coords provided
      const userLat = lat ? parseFloat(lat as string) : null;
      const userLng = lng ? parseFloat(lng as string) : null;
      const maxDist = radiusKm ? parseFloat(radiusKm as string) : 100;

      let enriched = items.map(m => {
        let distanceKm: number | undefined;
        if (userLat !== null && userLng !== null && !isNaN(userLat) && !isNaN(userLng)) {
          distanceKm = calculateDistanceKm(userLat, userLng, m.latitude, m.longitude);
        }
        return { ...m, distanceKm };
      });

      if (userLat !== null && userLng !== null && radiusKm) {
        enriched = enriched.filter(m => (m.distanceKm !== undefined ? m.distanceKm <= maxDist : true));
      }

      // Sorting
      if (sortBy === 'price_low') {
        enriched.sort((a, b) => a.dailyRate - b.dailyRate);
      } else if (sortBy === 'price_high') {
        enriched.sort((a, b) => b.dailyRate - a.dailyRate);
      } else if (sortBy === 'rating') {
        enriched.sort((a, b) => b.averageRating - a.averageRating);
      } else if (sortBy === 'distance' && userLat !== null && userLng !== null) {
        enriched.sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
      } else {
        // default newest / popularity
        enriched.sort((a, b) => b.totalRentals - a.totalRentals);
      }

      const p = parseInt(page as string, 10) || 1;
      const l = parseInt(limit as string, 10) || 20;
      const total = enriched.length;
      const paginated = enriched.slice((p - 1) * l, p * l);

      res.json({
        success: true,
        data: {
          items: paginated,
          machinery: paginated,
          total,
          page: p,
          totalPages: Math.ceil(total / l)
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const machinery = db.findById('machinery', id);
      if (!machinery) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      const owner = db.findById('users', machinery.ownerId);
      const ownerProfile = db.findOne('owners', (o: OwnerEntity) => o.userId === machinery.ownerId);

      // Fetch upcoming booked & maintenance dates
      const activeBookings = db.find('bookings', (b: BookingEntity) =>
        b.machineryId === id && ['CONFIRMED', 'ACTIVE', 'HANDOVER_PENDING'].includes(b.status)
      );

      const maintenances = db.find('maintenance', (m: MaintenanceEntity) =>
        m.machineryId === id && m.status !== 'COMPLETED'
      );

      const blockedDateRanges = [
        ...activeBookings.map(b => ({ startDate: b.startDate, endDate: b.endDate, reason: 'BOOKED' })),
        ...maintenances.map(m => ({ startDate: m.startDate, endDate: m.endDate, reason: 'MAINTENANCE' }))
      ];

      res.json({
        success: true,
        data: {
          machinery: {
            ...machinery,
            owner: owner
              ? {
                  id: owner.id,
                  name: owner.name,
                  phone: owner.phone,
                  avatarUrl: owner.avatarUrl,
                  location: `${ownerProfile?.district || 'Nagpur'}, ${ownerProfile?.state || 'Maharashtra'}`,
                  isVerified: ownerProfile?.verificationStatus === 'APPROVED'
                }
              : null,
            blockedDateRanges
          }
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async checkAvailability(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        throw new ApiError(400, 'INVALID_DATES', 'startDate and endDate (YYYY-MM-DD) are required.');
      }

      const start = new Date(startDate as string).getTime();
      const end = new Date(endDate as string).getTime();

      if (isNaN(start) || isNaN(end) || start > end) {
        throw new ApiError(400, 'INVALID_DATE_RANGE', 'Start date must be before or equal to end date.');
      }

      // Check overlapping bookings
      const bookings = db.find('bookings', (b: BookingEntity) => {
        if (b.machineryId !== id) return false;
        if (!['CONFIRMED', 'ACTIVE', 'HANDOVER_PENDING', 'PAYMENT_PENDING'].includes(b.status)) return false;
        const bStart = new Date(b.startDate).getTime();
        const bEnd = new Date(b.endDate).getTime();
        return Math.max(start, bStart) <= Math.min(end, bEnd);
      });

      // Check overlapping maintenance
      const maintenance = db.find('maintenance', (m: MaintenanceEntity) => {
        if (m.machineryId !== id) return false;
        if (m.status === 'COMPLETED') return false;
        const mStart = new Date(m.startDate).getTime();
        const mEnd = new Date(m.endDate).getTime();
        return Math.max(start, mStart) <= Math.min(end, mEnd);
      });

      const isAvailable = bookings.length === 0 && maintenance.length === 0;

      res.json({
        success: true,
        data: {
          machineryId: id,
          startDate,
          endDate,
          isAvailable,
          conflicts: [
            ...bookings.map(b => ({ type: 'BOOKING', id: b.id, startDate: b.startDate, endDate: b.endDate })),
            ...maintenance.map(m => ({ type: 'MAINTENANCE', id: m.id, startDate: m.startDate, endDate: m.endDate }))
          ]
        }
      });
    } catch (err) {
      next(err);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const body = req.body;

      const newId = `eq-${Date.now()}`;
      const newMachinery: MachineryEntity = {
        id: newId,
        ownerId: user.id,
        name: body.name,
        brand: body.brand || 'Agricultural Equipment',
        model: body.model || 'Standard Model',
        categoryId: body.categoryId || 'cat-tractors',
        categoryName: body.categoryName || 'Tractors',
        description: body.description || '',
        year: body.year || new Date().getFullYear(),
        horsepower: body.horsepower || 45,
        fuelType: body.fuelType || 'DIESEL',
        condition: body.condition || 'EXCELLENT',
        hourlyRate: body.hourlyRate || Math.round((body.dailyRate || 2000) / 7),
        dailyRate: body.dailyRate || 2000,
        weeklyRate: body.weeklyRate || (body.dailyRate || 2000) * 6,
        securityDeposit: body.securityDeposit || 1500,
        driverAvailable: Boolean(body.driverAvailable),
        driverCostPerDay: body.driverCostPerDay || (body.driverAvailable ? 400 : 0),
        deliveryAvailable: Boolean(body.deliveryAvailable),
        deliveryChargePerKm: body.deliveryChargePerKm || 12,
        location: body.location || `${body.district || 'Nagpur'}, ${body.state || 'Maharashtra'}`,
        district: body.district || 'Nagpur',
        state: body.state || 'Maharashtra',
        pincode: body.pincode || '440001',
        latitude: body.latitude || 21.1458,
        longitude: body.longitude || 79.0882,
        status: 'AVAILABLE',
        verificationStatus: 'APPROVED',
        averageRating: 5.0,
        totalReviews: 0,
        totalRentals: 0,
        images: body.images?.length
          ? body.images
          : ['https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80'],
        specifications: body.specifications || {},
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      db.create('machinery', newMachinery);

      auditService.log({
        actor: user,
        action: 'MACHINERY_CREATED',
        entity: 'Machinery',
        entityId: newId,
        newValue: { name: newMachinery.name, dailyRate: newMachinery.dailyRate }
      });

      res.status(201).json({
        success: true,
        data: { machinery: newMachinery }
      });
    } catch (err) {
      next(err);
    }
  },

  async update(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const existing = db.findById('machinery', id);

      if (!existing) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      if (existing.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to edit this machinery.');
      }

      const updated = db.update('machinery', id, req.body);

      auditService.log({
        actor: user,
        action: 'MACHINERY_UPDATED',
        entity: 'Machinery',
        entityId: id,
        previousValue: existing,
        newValue: updated
      });

      res.json({
        success: true,
        data: { machinery: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  async blockMaintenance(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { startDate, endDate, description } = req.body;

      const machinery = db.findById('machinery', id);
      if (!machinery) {
        throw new ApiError(404, 'NOT_FOUND', 'Machinery not found.');
      }

      if (machinery.ownerId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Only the machinery owner can schedule maintenance.');
      }

      const maintenanceRecord: MaintenanceEntity = {
        id: `maint-${Date.now()}`,
        machineryId: id,
        ownerId: user.id,
        startDate,
        endDate,
        description: description || 'Routine preventative maintenance and oil service',
        status: 'SCHEDULED',
        createdAt: new Date().toISOString()
      };

      db.create('maintenance', maintenanceRecord);

      res.status(201).json({
        success: true,
        data: { maintenance: maintenanceRecord }
      });
    } catch (err) {
      next(err);
    }
  }
};
