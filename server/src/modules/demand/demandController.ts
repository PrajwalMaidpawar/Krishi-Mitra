import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';

export const demandController = {
  async getRegionalDemandForecast(req: Request, res: Response, next: NextFunction) {
    try {
      const state = (req.query.state as string) || 'Maharashtra';
      const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });

      // Seasonal agriculture intelligence data
      const regionalInsights: Record<string, any> = {
        Maharashtra: {
          peakSeason: 'Kharif Harvesting & Rabi Sowing',
          currentDemandTier: 'HIGH',
          topDemandedEquipment: [
            { category: 'Combine Harvesters', demandScore: 94, surgeMultiplier: 1.15, suggestedAction: 'Book 5 days ahead' },
            { category: '45-60 HP 4WD Tractors', demandScore: 88, surgeMultiplier: 1.0, suggestedAction: 'High local availability' },
            { category: 'Seed Drills & Planters', demandScore: 82, surgeMultiplier: 1.05, suggestedAction: 'Moderate availability' }
          ],
          cropCycle: 'Soybean & Cotton harvest wrapping up; Wheat & Gram planting commencing',
          recommendedRateAdjustment: '+10% for Harvesters, Standard for Tractors'
        },
        Punjab: {
          peakSeason: 'Wheat Sowing & Paddy Stubble Management',
          currentDemandTier: 'VERY_HIGH',
          topDemandedEquipment: [
            { category: 'Super Seeders & Happy Seeders', demandScore: 98, surgeMultiplier: 1.25, suggestedAction: 'Critical booking rush' },
            { category: 'Mulchers & Straw Choppers', demandScore: 91, surgeMultiplier: 1.2, suggestedAction: 'Subsidy eligible rentals' },
            { category: '55+ HP Tractors', demandScore: 86, surgeMultiplier: 1.1, suggestedAction: 'In-demand for deep tilling' }
          ],
          cropCycle: 'Paddy harvesting concluding; intensive wheat planting window',
          recommendedRateAdjustment: '+20% for Happy Seeders'
        },
        Karnataka: {
          peakSeason: 'Rabi Cultivation & Horticultural Maintenance',
          currentDemandTier: 'MODERATE',
          topDemandedEquipment: [
            { category: 'Mini Tractors (20-30 HP)', demandScore: 78, surgeMultiplier: 1.0, suggestedAction: 'Abundant orchard availability' },
            { category: 'Power Weeders & Tillers', demandScore: 74, surgeMultiplier: 1.0, suggestedAction: 'High demand in sugarcane belt' },
            { category: 'Boom Sprayers & Drone Sprayers', demandScore: 81, surgeMultiplier: 1.1, suggestedAction: 'Pre-order for pest treatment' }
          ],
          cropCycle: 'Sugarcane interculture and maize harvest',
          recommendedRateAdjustment: 'Standard base rates'
        }
      };

      const fallback = {
        peakSeason: 'Seasonal Sowing / Harvesting',
        currentDemandTier: 'NORMAL',
        topDemandedEquipment: [
          { category: 'Multi-Crop Harvesters', demandScore: 85, surgeMultiplier: 1.1, suggestedAction: 'Plan ahead' },
          { category: 'Standard Farm Tractors', demandScore: 80, surgeMultiplier: 1.0, suggestedAction: 'Available across all districts' },
          { category: 'Rotavators & Cultivators', demandScore: 75, surgeMultiplier: 1.0, suggestedAction: 'Readily available' }
        ],
        cropCycle: 'Active crop season',
        recommendedRateAdjustment: 'Standard market rates'
      };

      const stateInsight = regionalInsights[state] || fallback;

      res.json({
        success: true,
        data: {
          state,
          currentMonth,
          insight: stateInsight
        }
      });
    } catch (err) {
      next(err);
    }
  }
};
