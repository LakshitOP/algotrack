import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth.middleware';
import { getRecommendations, getDailyPlan } from '../services/recommendation.service';
import { getWeakTopics, getStrongTopics } from '../services/analytics.service';

export const getRecommendationsController = async (req: AuthRequest, res: Response) => {
  try {
    const [recommendations, weakTopics, strongTopics] = await Promise.all([
      getRecommendations(req.user!.id),
      getWeakTopics(req.user!.id),
      getStrongTopics(req.user!.id),
    ]);

    res.json({ recommendations, weakTopics, strongTopics });
  } catch (e) {
    console.error('[Recommendations] Error:', e);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
};

export const getDailyPlanController = async (req: AuthRequest, res: Response) => {
  try {
    const plan = await getDailyPlan(req.user!.id);
    res.json(plan);
  } catch (e) {
    res.status(500).json({ error: 'Failed to generate daily plan' });
  }
};
