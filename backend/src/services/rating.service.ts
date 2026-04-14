import { prisma } from '../config/prisma';
import { getAccuracyStats, getStreak } from './analytics.service';

export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT';

export const getSkillLevel = (rating: number): SkillLevel => {
  if (rating < 800) return 'BEGINNER';
  if (rating < 1400) return 'INTERMEDIATE';
  if (rating < 2000) return 'ADVANCED';
  return 'EXPERT';
};

export const computeGlobalRating = async (userId: string): Promise<number> => {
  const subs = await prisma.submission.findMany({
    where: { userId, status: 'ACCEPTED' },
  });

  // Base score from problem difficulty
  let rawScore = 0;
  for (const sub of subs) {
    const numeric = Number(sub.difficulty);
    if (!isNaN(numeric) && numeric > 0) {
      rawScore += numeric;
    } else {
      if (sub.difficulty === 'EASY') rawScore += 800;
      else if (sub.difficulty === 'MEDIUM') rawScore += 1400;
      else if (sub.difficulty === 'HARD') rawScore += 2000;
      else rawScore += 600;
    }
  }

  const baseRating = subs.length > 0 ? Math.round(rawScore / subs.length) : 0;

  // Activity bonus (capped at +400)
  const activityBonus = Math.min(subs.length * 3, 400);

  // Accuracy factor — penalizes high WA/TLE rate
  const accuracy = await getAccuracyStats(userId);
  const accuracyRatio = accuracy.total > 0 ? accuracy.accepted / accuracy.total : 1;
  const accuracyBonus = Math.round(accuracyRatio * 200);

  // Streak bonus (capped at +200)
  const streak = await getStreak(userId);
  const streakBonus = Math.min(streak * 10, 200);

  // Contest performance bonus
  const contestParticipations = await prisma.contestParticipation.findMany({
    where: { userId },
  });
  const contestBonus = contestParticipations.reduce(
    (acc, cp) => acc + Math.max(cp.ratingDelta, 0),
    0
  );

  const finalRating = Math.max(
    0,
    Math.round(baseRating + activityBonus + accuracyBonus + streakBonus + contestBonus)
  );
  const skillLevel = getSkillLevel(finalRating);

  // Persist rating + skill level
  await prisma.user.update({
    where: { id: userId },
    data: { globalRating: finalRating, skillLevel: skillLevel as any },
  });

  // Save historical snapshot
  await prisma.ratingHistory.create({
    data: { userId, rating: finalRating },
  });

  return finalRating;
};
