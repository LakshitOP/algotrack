import { Router } from 'express';
import {
  getDashboardAnalytics,
  getTopics,
  getAccuracy,
  getHeatmap,
} from '../controllers/analytics.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateToken as any);

router.get('/dashboard', getDashboardAnalytics as any);
router.get('/topics', getTopics as any);
router.get('/accuracy', getAccuracy as any);
router.get('/heatmap', getHeatmap as any);

export default router;
