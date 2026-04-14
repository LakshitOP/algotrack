import { prisma } from '../config/prisma';
import { getWeakTopics } from './analytics.service';

export interface RecommendedProblem {
  problemId: string;
  problemName: string;
  platform: string;
  difficulty: string;
  topics: string[];
  type: 'retry' | 'new';
  reason: string;
  url?: string;
}

const buildProblemUrl = (platform: string, problemId: string, problemName?: string): string => {
  switch (platform) {
    case 'CODEFORCES': {
      const contestId = problemId.replace(/[A-Z]+$/, '');
      const index = problemId.replace(/^\d+/, '');
      return `https://codeforces.com/problemset/problem/${contestId}/${index}`;
    }
    case 'LEETCODE':
      return `https://leetcode.com/problems/${problemName
        ?.toLowerCase()
        .replace(/\s+/g, '-')
        .replace(/[^a-z0-9-]/g, '') ?? problemId}/`;
    case 'CODECHEF':
      return `https://www.codechef.com/problems/${problemId}`;
    case 'ATCODER':
      return `https://atcoder.jp/contests/${problemId.split('_')[0]}/tasks/${problemId}`;
    default:
      return '#';
  }
};

// Problems previously attempted but never AC'd in weak topics
const getRetryProblems = async (
  userId: string,
  weakTopics: string[]
): Promise<RecommendedProblem[]> => {
  const whereClause = weakTopics.length > 0
    ? { userId, status: { not: 'ACCEPTED' as const }, topics: { hasSome: weakTopics } }
    : { userId, status: { not: 'ACCEPTED' as const } };

  const wrongAttempts = await prisma.submission.findMany({
    where: whereClause,
    distinct: ['problemId'],
    orderBy: { submittedAt: 'desc' },
    take: 30,
  });

  const acIds = new Set(
    (
      await prisma.submission.findMany({
        where: { userId, status: 'ACCEPTED' },
        select: { problemId: true },
      })
    ).map((s) => s.problemId)
  );

  return wrongAttempts
    .filter((s) => !acIds.has(s.problemId))
    .slice(0, 5)
    .map((s) => {
      const matchedTopic = weakTopics.find((t) => s.topics.includes(t));
      return {
        problemId: s.problemId,
        problemName: s.problemName,
        platform: s.platform,
        difficulty: s.difficulty,
        topics: s.topics,
        type: 'retry',
        reason: matchedTopic
          ? `Weak topic detected: ${matchedTopic}`
          : 'Previously attempted – keep trying!',
        url: buildProblemUrl(s.platform, s.problemId, s.problemName),
      };
    });
};

// New problems the user has NEVER attempted, matching weak topics, pulled from other users' AC'd submissions
const getNewProblems = async (
  userId: string,
  weakTopics: string[],
  limit = 5
): Promise<RecommendedProblem[]> => {
  const attempted = await prisma.submission.findMany({
    where: { userId },
    select: { problemId: true },
    distinct: ['problemId'],
  });
  const attemptedIds = new Set(attempted.map((s) => s.problemId));

  const whereClause = weakTopics.length > 0
    ? { status: 'ACCEPTED', topics: { hasSome: weakTopics } }
    : { status: 'ACCEPTED' };

  const pool = await prisma.submission.findMany({
    where: whereClause,
    distinct: ['problemId'],
    orderBy: { submittedAt: 'desc' },
    take: 300,
  });

  return pool
    .filter((s) => !attemptedIds.has(s.problemId))
    .slice(0, limit)
    .map((s) => {
      const matchedTopic = weakTopics.find((t) => s.topics.includes(t));
      return {
        problemId: s.problemId,
        problemName: s.problemName,
        platform: s.platform,
        difficulty: s.difficulty,
        topics: s.topics,
        type: 'new',
        reason: matchedTopic
          ? `Strengthen weak topic: ${matchedTopic}`
          : 'Expand your range',
        url: buildProblemUrl(s.platform, s.problemId, s.problemName),
      };
    });
};

export const getRecommendations = async (userId: string): Promise<RecommendedProblem[]> => {
  const weakTopics = await getWeakTopics(userId);
  const weakTopicNames = weakTopics.map((t) => t.topic);

  const [retryProblems, newProblems] = await Promise.all([
    getRetryProblems(userId, weakTopicNames),
    getNewProblems(userId, weakTopicNames, 5),
  ]);

  // Interleave: retry first, then new, total up to 10
  const combined: RecommendedProblem[] = [];
  const maxLen = Math.max(retryProblems.length, newProblems.length);
  for (let i = 0; i < maxLen && combined.length < 10; i++) {
    if (retryProblems[i]) combined.push(retryProblems[i]);
    if (newProblems[i] && combined.length < 10) combined.push(newProblems[i]);
  }

  return combined;
};

export const getDailyPlan = async (userId: string) => {
  const weakTopics = await getWeakTopics(userId);
  const weakTopicNames = weakTopics.map((t) => t.topic);

  const solved = await prisma.submission.findMany({
    where: { userId, status: 'ACCEPTED' },
    select: { problemId: true },
    distinct: ['problemId'],
  });
  const solvedIds = new Set(solved.map((s) => s.problemId));

  const whereClause = weakTopicNames.length > 0
    ? { status: 'ACCEPTED', topics: { hasSome: weakTopicNames } }
    : { status: 'ACCEPTED' };

  const pool = await prisma.submission.findMany({
    where: whereClause,
    distinct: ['problemId'],
    take: 300,
  });

  const unsolved = pool.filter((s) => !solvedIds.has(s.problemId));

  const pick = (difficulty: string, n: number): RecommendedProblem[] =>
    unsolved
      .filter(
        (s) =>
          s.difficulty?.toUpperCase() === difficulty ||
          s.difficulty?.toLowerCase() === difficulty.toLowerCase()
      )
      .slice(0, n)
      .map((s) => ({
        problemId: s.problemId,
        problemName: s.problemName,
        platform: s.platform,
        difficulty: s.difficulty,
        topics: s.topics,
        type: 'new' as const,
        reason: `Daily plan – ${difficulty.toLowerCase()}`,
        url: buildProblemUrl(s.platform, s.problemId, s.problemName),
      }));

  return {
    easy: pick('EASY', 2),
    medium: pick('MEDIUM', 2),
    hard: pick('HARD', 1),
  };
};
