import axios from 'axios';
import { prisma } from '../../config/prisma';

export const fetchCodeforcesSubmissions = async (userId: string, handle: string) => {
  console.log(`[CF] Fetching ALL submissions for handle: ${handle}`);

  // Use count=10000 to get up to 10k submissions in one call
  const res = await axios.get(
    `https://codeforces.com/api/user.status?handle=${handle}&from=1&count=10000`,
    { timeout: 30000 }
  );

  if (res.data.status !== 'OK') {
    throw new Error(`Codeforces API returned: ${res.data.comment}`);
  }

  const allSubmissions: any[] = res.data.result;
  console.log(`[CF] Total submissions from API: ${allSubmissions.length}`);

  // Fetch existing submission keys in ONE query (avoids N+1 problem)
  const existing = await prisma.submission.findMany({
    where: { userId, platform: 'CODEFORCES' },
    select: { problemId: true, submittedAt: true },
  });
  const existingKeys = new Set(
    existing.map((e) => `${e.problemId}_${e.submittedAt.getTime()}`)
  );
  console.log(`[CF] Already stored: ${existingKeys.size} submissions`);

  // Filter out already-stored submissions and build insert payload
  const toInsert = [];
  for (const sub of allSubmissions) {
    if (!sub.problem.contestId) continue;

    const problemId = `${sub.problem.contestId}${sub.problem.index}`;
    const submittedAt = new Date(sub.creationTimeSeconds * 1000);
    const key = `${problemId}_${submittedAt.getTime()}`;

    if (existingKeys.has(key)) continue;

    const verdict = sub.verdict ?? 'UNKNOWN';
    let status: string;
    if (verdict === 'OK') status = 'ACCEPTED';
    else if (verdict === 'WRONG_ANSWER') status = 'WRONG_ANSWER';
    else if (verdict === 'TIME_LIMIT_EXCEEDED') status = 'TIME_LIMIT_EXCEEDED';
    else if (verdict === 'MEMORY_LIMIT_EXCEEDED') status = 'MEMORY_LIMIT_EXCEEDED';
    else if (verdict === 'RUNTIME_ERROR') status = 'RUNTIME_ERROR';
    else if (verdict === 'COMPILATION_ERROR') status = 'COMPILATION_ERROR';
    else status = verdict;

    toInsert.push({
      userId,
      platform: 'CODEFORCES',
      problemId,
      problemName: sub.problem.name,
      difficulty: sub.problem.rating ? sub.problem.rating.toString() : '0',
      topics: sub.problem.tags ?? [],
      status,
      language: sub.programmingLanguage ?? 'Unknown',
      executionTimeMs: sub.timeConsumedMillis ?? null,
      submittedAt,
    });
  }

  // Batch insert all new submissions at once
  if (toInsert.length > 0) {
    await prisma.submission.createMany({
      data: toInsert,
      skipDuplicates: true, // Safety net for any edge-case duplicates
    });
    console.log(`[CF] Inserted ${toInsert.length} new submissions for ${handle}`);
  } else {
    console.log(`[CF] No new submissions to insert for ${handle}`);
  }

  // Fetch rating
  try {
    const infoRes = await axios.get(`https://codeforces.com/api/user.info?handles=${handle}`);
    if (infoRes.data.status === 'OK' && infoRes.data.result.length > 0) {
      return { rating: infoRes.data.result[0].rating };
    }
  } catch (error) {
    console.log('[CF] Could not fetch user info for rating.');
  }

  return { rating: undefined };
};
