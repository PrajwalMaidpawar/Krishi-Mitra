import { Router } from 'express';
import { demandController } from './demandController';

const router = Router();

router.get('/forecast', demandController.getRegionalDemandForecast);

export default router;
