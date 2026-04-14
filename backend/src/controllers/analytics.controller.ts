import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import {
  getFullDashboard,
  getTopicStats,
  getWeakTopics,
  getStrongTopics,
  getAccuracyStats,
  getActivityHeatmap,
} from '../services/analytics.service';

export const getDashboardAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const data = await getFullDashboard(req.user!.id);
    res.json(data);
  } catch (e) {
    console.error('[Analytics] Dashboard error:', e);
    res.status(500).json({ error: 'Failed to generate analytics' });
  }
};

export const getTopics = async (req: AuthRequest, res: Response) => {
  try {
    const [all, weak, strong] = await Promise.all([
      getTopicStats(req.user!.id),
      getWeakTopics(req.user!.id),
      getStrongTopics(req.user!.id),
    ]);
    res.json({ all, weak, strong });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch topic stats' });
  }
};

export const getAccuracy = async (req: AuthRequest, res: Response) => {
  try {
    const stats = await getAccuracyStats(req.user!.id);
    res.json(stats);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch accuracy' });
  }
};

export const getHeatmap = async (req: AuthRequest, res: Response) => {
  try {
    const data = await getActivityHeatmap(req.user!.id);
    res.json(data);
  } catch (e) {
    console.error('[Analytics] Heatmap error:', e);
    res.status(500).json({ error: 'Failed to generate heatmap' });
  }
};
