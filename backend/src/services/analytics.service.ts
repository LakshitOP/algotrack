import { prisma } from '../config/prisma';

export interface TopicStat {
  topic: string;
  accepted: number;
  total: number;
  accuracy: number;
}

export const getTopicStats = async (userId: string): Promise<TopicStat[]> => {
  const subs = await prisma.submission.findMany({ where: { userId } });

  const topicMap: Record<string, { accepted: number; total: number }> = {};
  for (const sub of subs) {
    for (const topic of sub.topics) {
      if (!topicMap[topic]) topicMap[topic] = { accepted: 0, total: 0 };
      topicMap[topic].total += 1;
      if (sub.status === 'ACCEPTED') topicMap[topic].accepted += 1;
    }
  }

  return Object.entries(topicMap)
    .map(([topic, stats]) => ({
      topic,
      accepted: stats.accepted,
      total: stats.total,
      accuracy: stats.total > 0 ? Math.round((stats.accepted / stats.total) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);
};

export const getWeakTopics = async (userId: string): Promise<TopicStat[]> => {
  const stats = await getTopicStats(userId);
  return stats
    .filter((t) => t.total >= 2)
    .filter((t) => t.accuracy < 60)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 6);
};

export const getStrongTopics = async (userId: string): Promise<TopicStat[]> => {
  const stats = await getTopicStats(userId);
  return stats
    .filter((t) => t.total >= 3)
    .filter((t) => t.accuracy >= 75)
    .sort((a, b) => b.accuracy - a.accuracy)
    .slice(0, 6);
};

export interface AccuracyStats {
  accepted: number;
  wrongAnswer: number;
  timeLimitExceeded: number;
  total: number;
  accuracy: number;
}

export const getAccuracyStats = async (userId: string): Promise<AccuracyStats> => {
  const [accepted, wa, tle, total] = await Promise.all([
    prisma.submission.count({ where: { userId, status: 'ACCEPTED' } }),
    prisma.submission.count({ where: { userId, status: 'WRONG_ANSWER' } }),
    prisma.submission.count({ where: { userId, status: 'TIME_LIMIT_EXCEEDED' } }),
    prisma.submission.count({ where: { userId } }),
  ]);

  return {
    accepted,
    wrongAnswer: wa,
    timeLimitExceeded: tle,
    total,
    accuracy: total > 0 ? Math.round((accepted / total) * 100) : 0,
  };
};

export const getAvgSolveTime = async (userId: string): Promise<number> => {
  const result = await prisma.submission.aggregate({
    where: { userId, status: 'ACCEPTED', executionTimeMs: { not: null } },
    _avg: { executionTimeMs: true },
  });
  return Math.round(result._avg.executionTimeMs ?? 0);
};

export const getDifficultyDistribution = async (userId: string) => {
  const stats = await prisma.submission.groupBy({
    by: ['difficulty'],
    where: { userId, status: 'ACCEPTED' },
    _count: { _all: true },
  });
  return stats.map((s) => ({ difficulty: s.difficulty, count: s._count._all }));
};

export const getPlatformDistribution = async (userId: string) => {
  const stats = await prisma.submission.groupBy({
    by: ['platform'],
    where: { userId, status: 'ACCEPTED' },
    _count: { _all: true },
  });
  return stats.map((s) => ({ platform: s.platform, count: s._count._all }));
};

export const getRatingHistory = async (userId: string) => {
  const history = await prisma.ratingHistory.findMany({
    where: { userId },
    orderBy: { snapshot: 'asc' },
    take: 30,
  });
  if (history.length === 0) return [];
  return history.map((h) => ({
    date: h.snapshot.toISOString().split('T')[0],
    rating: h.rating,
  }));
};

export const getStreak = async (userId: string): Promise<number> => {
  const subs = await prisma.submission.findMany({
    where: { userId, status: 'ACCEPTED' },
    orderBy: { submittedAt: 'desc' },
    select: { submittedAt: true },
  });

  if (subs.length === 0) return 0;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const uniqueDays = [
    ...new Set(
      subs.map((s) => {
        const d = new Date(s.submittedAt);
        d.setHours(0, 0, 0, 0);
        return d.getTime();
      })
    ),
  ].sort((a, b) => b - a);

  let streak = 0;
  let expected = today.getTime();

  for (const day of uniqueDays) {
    if (day === expected || day === expected - 86400000) {
      streak++;
      expected = day - 86400000;
    } else break;
  }

  return streak;
};

// ─── Activity Heatmap ─────────────────────────────────────────────────────────

export interface HeatmapEntry {
  date: string;   // YYYY-MM-DD
  count: number;  // unique problems solved that day
}

export interface HeatmapStats {
  totalSolved: number;
  lastYearSolved: number;
  lastMonthSolved: number;
  maxStreak: number;
  lastYearStreak: number;
  lastMonthStreak: number;
}

function computeConsecutiveStreak(sortedDays: string[]): number {
  if (sortedDays.length === 0) return 0;
  let max = 1;
  let current = 1;
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = new Date(sortedDays[i - 1]).getTime();
    const curr = new Date(sortedDays[i]).getTime();
    if (curr - prev === 86400000) {
      current++;
      if (current > max) max = current;
    } else {
      current = 1;
    }
  }
  return max;
}

export const getActivityHeatmap = async (
  userId: string
): Promise<{ heatmap: HeatmapEntry[]; stats: HeatmapStats }> => {
  const subs = await prisma.submission.findMany({
    where: { userId, status: 'ACCEPTED' },
    select: { submittedAt: true, problemId: true },
    orderBy: { submittedAt: 'asc' },
  });

  // Count unique problems per day (a problem solved on the same day counts once)
  const dayProblemMap: Record<string, Set<string>> = {};
  for (const sub of subs) {
    const date = sub.submittedAt.toISOString().split('T')[0];
    if (!dayProblemMap[date]) dayProblemMap[date] = new Set();
    dayProblemMap[date].add(sub.problemId);
  }

  const heatmap: HeatmapEntry[] = Object.entries(dayProblemMap).map(([date, problems]) => ({
    date,
    count: problems.size,
  }));

  // Time windows
  const now = new Date();
  const oneYearAgo = new Date(now);
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const oneMonthAgo = new Date(now);
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  let totalSolved = 0;
  let lastYearSolved = 0;
  let lastMonthSolved = 0;

  const allDays: string[] = [];
  const lastYearDays: string[] = [];
  const lastMonthDays: string[] = [];

  for (const [date, problems] of Object.entries(dayProblemMap)) {
    const d = new Date(date);
    const count = problems.size;
    totalSolved += count;
    allDays.push(date);
    if (d >= oneYearAgo) { lastYearSolved += count; lastYearDays.push(date); }
    if (d >= oneMonthAgo) { lastMonthSolved += count; lastMonthDays.push(date); }
  }

  allDays.sort();
  lastYearDays.sort();
  lastMonthDays.sort();

  return {
    heatmap,
    stats: {
      totalSolved,
      lastYearSolved,
      lastMonthSolved,
      maxStreak: computeConsecutiveStreak(allDays),
      lastYearStreak: computeConsecutiveStreak(lastYearDays),
      lastMonthStreak: computeConsecutiveStreak(lastMonthDays),
    },
  };
};

// ─────────────────────────────────────────────────────────────────────────────

export const getFullDashboard = async (userId: string) => {
  const [
    accuracyStats,
    difficultyDist,
    platformDist,
    topicStats,
    ratingHistory,
    streak,
    avgSolveTime,
    user,
  ] = await Promise.all([
    getAccuracyStats(userId),
    getDifficultyDistribution(userId),
    getPlatformDistribution(userId),
    getTopicStats(userId),
    getRatingHistory(userId),
    getStreak(userId),
    getAvgSolveTime(userId),
    prisma.user.findUnique({
      where: { id: userId },
      select: { globalRating: true, skillLevel: true, fullName: true, avatarUrl: true },
    }),
  ]);

  return {
    globalRating: user?.globalRating ?? 0,
    skillLevel: user?.skillLevel ?? 'BEGINNER',
    problemsSolved: accuracyStats.accepted,
    totalSubmissions: accuracyStats.total,
    accuracy: accuracyStats.accuracy,
    streak,
    avgSolveTimeMs: avgSolveTime,
    difficultyDistribution: difficultyDist,
    platformDistribution: platformDist,
    topicStats: topicStats.slice(0, 20),
    ratingHistory,
  };
};
