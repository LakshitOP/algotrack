import { Router } from 'express';
import {
  getRecommendationsController,
  getDailyPlanController,
} from '../controllers/recommendations.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateToken as any);

router.get('/', getRecommendationsController as any);
router.get('/daily-plan', getDailyPlanController as any);

export default router;
