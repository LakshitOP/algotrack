import axios from 'axios';
import { prisma } from '../../config/prisma';

export const fetchLeetcodeSubmissions = async (userId: string, username: string) => {
    try {
        console.log(`[LC] Fetching LeetCode submissions for ${username}...`);
        const res = await axios.get(`https://alfa-leetcode-api.onrender.com/${username}/acSubmission`);
        
        if (!res.data || !res.data.submission) {
            console.log(`[LC] No submission data found for ${username}`);
            return;
        }

        const submissions = res.data.submission;
        console.log(`[LC] Total submissions from API: ${submissions.length}`);

        // Get existing to avoid duplicates easily
        const existing = await prisma.submission.findMany({
            where: { userId, platform: 'LEETCODE' },
            select: { problemId: true, submittedAt: true }
        });
        const existingKeys = new Set(
            existing.map((e) => `${e.problemId}_${e.submittedAt.getTime()}`)
        );

        const toInsert = [];
        for (const sub of submissions) {
            const timestampMs = parseInt(sub.timestamp) * 1000;
            const key = `${sub.titleSlug}_${timestampMs}`;
            
            if (existingKeys.has(key)) continue;

            toInsert.push({
                userId,
                platform: 'LEETCODE',
                problemId: sub.titleSlug,
                problemName: sub.title,
                difficulty: 'UNKNOWN', // Aggregated later or via separate API call
                topics: [],
                status: sub.statusDisplay === 'Accepted' ? 'ACCEPTED' : sub.statusDisplay.toUpperCase(),
                language: sub.lang,
                submittedAt: new Date(timestampMs)
            });
        }
        
        if (toInsert.length > 0) {
            await prisma.submission.createMany({
                data: toInsert,
                skipDuplicates: true
            });
            console.log(`[LC] Inserted ${toInsert.length} new submissions for ${username}`);
        } else {
            console.log(`[LC] No new submissions to insert for ${username}`);
        }

        // Fetch rating
        try {
            const contestRes = await axios.get(`https://alfa-leetcode-api.onrender.com/${username}/contest`);
            if (contestRes.data && contestRes.data.contestRating) {
                return { rating: Math.round(contestRes.data.contestRating) };
            }
        } catch (e) {
            console.log(`[LC] Could not fetch contest info for rating.`);
        }
    } catch (e: any) {
        console.error(`[LC] Failed to fetch LeetCode data for ${username}:`, e.message);
    }
    return { rating: undefined };
};
