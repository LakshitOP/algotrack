import { Response } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';

export const listContests = async (req: AuthRequest, res: Response) => {
  try {
    const { type } = req.query; // 'upcoming' | 'past'
    const now = new Date();

    const where =
      type === 'upcoming'
        ? { startTime: { gte: now } }
        : type === 'past'
        ? { endTime: { lt: now } }
        : {};

    const [contests, userParticipations] = await Promise.all([
      prisma.contest.findMany({
        where,
        orderBy: { startTime: type === 'upcoming' ? 'asc' : 'desc' },
        take: 50,
        include: { participations: { where: { userId: req.user!.id } } },
      }),
      prisma.contestParticipation.findMany({
        where: { userId: req.user!.id },
        select: { contestId: true },
      }),
    ]);

    const participatedIds = new Set(userParticipations.map((p) => p.contestId));

    const enriched = contests.map((c) => ({
      id: c.id,
      platform: c.platform,
      name: c.name,
      startTime: c.startTime,
      endTime: c.endTime,
      url: c.url,
      participated: participatedIds.has(c.id),
      myResult: c.participations[0] ?? null,
      isUpcoming: c.startTime > now,
    }));

    res.json(enriched);
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch contests' });
  }
};

export const logParticipation = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { id: contestId } = req.params;
    const { rank, ratingDelta, problemsSolved } = req.body;

    const participation = await prisma.contestParticipation.upsert({
      where: { userId_contestId: { userId, contestId } },
      update: { rank, ratingDelta: ratingDelta ?? 0, problemsSolved: problemsSolved ?? 0 },
      create: { userId, contestId, rank, ratingDelta: ratingDelta ?? 0, problemsSolved: problemsSolved ?? 0 },
    });

    res.json({ message: 'Participation logged', participation });
  } catch (e) {
    res.status(500).json({ error: 'Failed to log participation' });
  }
};

export const createContest = async (req: AuthRequest, res: Response) => {
  try {
    const { platform, name, startTime, endTime, url } = req.body;
    if (!platform || !name || !startTime || !endTime || !url) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const contest = await prisma.contest.create({
      data: { platform: platform.toUpperCase(), name, startTime: new Date(startTime), endTime: new Date(endTime), url },
    });

    res.status(201).json(contest);
  } catch (e) {
    res.status(500).json({ error: 'Failed to create contest' });
  }
};
