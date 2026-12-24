import axios from 'axios';
import { prisma } from '../../config/prisma';

export const fetchAtCoderSubmissions = async (userId: string, handle: string) => {
    try {
        console.log(`[AtCoder] Fetching submissions for ${handle}...`);
        
        // Atcoder problems generally sourced via Kenkoooo's AtCoder API wrapper
        const res = await axios.get(`https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${handle}&from_second=0`);
        const submissions = res.data;

        console.log(`[AtCoder] Total submissions from API: ${submissions.length}`);

        // Fetch existing
        const existing = await prisma.submission.findMany({
            where: { userId, platform: 'ATCODER' },
            select: { problemId: true, submittedAt: true }
        });
        const existingKeys = new Set(
            existing.map(e => `${e.problemId}_${e.submittedAt.getTime()}`)
        );

        const toInsert = [];
        for (const sub of submissions) {
            const submittedAt = new Date(sub.epoch_second * 1000);
            const key = `${sub.problem_id}_${submittedAt.getTime()}`;
            
            if (existingKeys.has(key)) continue;

            toInsert.push({
                userId,
                platform: 'ATCODER',
                problemId: sub.problem_id,
                problemName: sub.problem_id,
                difficulty: sub.point ? sub.point.toString() : 'UNKNOWN',
                topics: [],
                status: sub.result === 'AC' ? 'ACCEPTED' : sub.result,
                language: sub.language,
                executionTimeMs: sub.execution_time,
                submittedAt
            });
        }

        if (toInsert.length > 0) {
            await prisma.submission.createMany({
                data: toInsert,
                skipDuplicates: true
            });
            console.log(`[AtCoder] Inserted ${toInsert.length} new submissions for ${handle}`);
        } else {
            console.log(`[AtCoder] No new submissions to insert for ${handle}`);
        }
    } catch (e: any) {
        console.error(`[AtCoder] Failed to fetch AtCoder data for ${handle}:`, e.message);
    }
};
