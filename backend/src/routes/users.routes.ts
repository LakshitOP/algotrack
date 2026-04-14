import { Router } from 'express';
import { getMe, linkPlatform, triggerSync, unlinkPlatform } from '../controllers/users.controller';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();
router.use(authenticateToken as any);

router.get('/me', getMe as any);
router.post('/platforms', linkPlatform as any);
router.post('/sync', triggerSync as any);
router.delete('/platforms/:platform', unlinkPlatform as any);

export default router;
