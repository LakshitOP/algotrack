import { Router } from 'express';
import { listContests, logParticipation, createContest } from '../controllers/contests.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateToken as any);

router.get('/', listContests as any);
router.post('/', createContest as any);
router.post('/:id/participate', logParticipation as any);

export default router;
