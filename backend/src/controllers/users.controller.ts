import { Response } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';
import { syncPlatformData } from '../jobs/workers/sync-platforms.worker';

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user?.id },
      include: { profiles: true },
    });

    if (!user) return res.status(404).json({ error: 'User not found' });

    const { passwordHash, ...safeUser } = user;
    res.json(safeUser);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
};

export const linkPlatform = async (req: AuthRequest, res: Response) => {
  try {
    const { platform, platformUsername } = req.body;
    if (!platform || !platformUsername) {
      return res.status(400).json({ error: 'platform and platformUsername are required' });
    }

    const profile = await prisma.platformProfile.upsert({
      where: { userId_platform: { userId: req.user!.id, platform: platform.toUpperCase() } },
      update: { platformUsername },
      create: {
        userId: req.user!.id,
        platform: platform.toUpperCase(),
        platformUsername,
      },
    });

    // Fire-and-forget inline sync (no Redis needed)
    setImmediate(async () => {
      try {
        await syncPlatformData(req.user!.id);
      } catch (e) {
        console.error('[Sync] Inline sync failed:', e);
      }
    });

    res.status(201).json({
      message: 'Platform linked! Sync started in background.',
      profile,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to link platform' });
  }
};

export const triggerSync = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    // Fire and forget
    setImmediate(async () => {
      try {
        await syncPlatformData(userId);
      } catch (e) {
        console.error('[Sync] Manual sync failed:', e);
      }
    });

    res.json({ message: 'Sync started. Your data will update shortly.' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to trigger sync' });
  }
};

export const unlinkPlatform = async (req: AuthRequest, res: Response) => {
  try {
    const { platform } = req.params;
    await prisma.platformProfile.delete({
      where: {
        userId_platform: { userId: req.user!.id, platform: platform.toUpperCase() },
      },
    });
    res.json({ message: 'Platform unlinked' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to unlink platform' });
  }
};
