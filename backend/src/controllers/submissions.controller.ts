import { Response, Request } from 'express';
import { prisma } from '../config/prisma';
import { AuthRequest } from '../middlewares/auth.middleware';

export const listSubmissions = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
    const skip = (page - 1) * limit;

    const { platform, status, topic } = req.query;

    const where: any = { userId };
    if (platform) where.platform = (platform as string).toUpperCase();
    if (status) where.status = (status as string).toUpperCase();
    if (topic) where.topics = { has: topic as string };

    const [submissions, total] = await Promise.all([
      prisma.submission.findMany({
        where,
        orderBy: { submittedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.submission.count({ where }),
    ]);

    res.json({
      submissions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch submissions' });
  }
};

export const logManualSubmission = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const {
      platform,
      problemId,
      problemName,
      difficulty,
      topics,
      status,
      language,
      executionTimeMs,
      timeTakenMins,
      submittedAt,
    } = req.body;

    if (!platform || !problemId || !problemName || !difficulty || !status || !language) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const submission = await prisma.submission.create({
      data: {
        userId,
        platform: platform.toUpperCase(),
        problemId,
        problemName,
        difficulty,
        topics: topics ?? [],
        status: status.toUpperCase(),
        language,
        executionTimeMs: executionTimeMs ?? null,
        timeTakenMins: timeTakenMins ?? null,
        submittedAt: submittedAt ? new Date(submittedAt) : new Date(),
      },
    });

    res.status(201).json({ message: 'Submission logged', submission });
  } catch (e) {
    res.status(500).json({ error: 'Failed to log submission' });
  }
};

export const getSubmissionStats = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const [total, accepted, platforms] = await Promise.all([
      prisma.submission.count({ where: { userId } }),
      prisma.submission.count({ where: { userId, status: 'ACCEPTED' } }),
      prisma.submission.groupBy({
        by: ['platform'],
        where: { userId },
        _count: { _all: true },
      }),
    ]);

    res.json({ total, accepted, platforms: platforms.map(p => ({ platform: p.platform, count: p._count._all })) });
  } catch (e) {
    res.status(500).json({ error: 'Failed to fetch submission stats' });
  }
};
