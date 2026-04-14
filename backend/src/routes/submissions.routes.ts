import { Router } from 'express';
import {
  listSubmissions,
  logManualSubmission,
  getSubmissionStats,
} from '../controllers/submissions.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateToken as any);

router.get('/', listSubmissions as any);
router.get('/stats', getSubmissionStats as any);
router.post('/manual', logManualSubmission as any);

export default router;
