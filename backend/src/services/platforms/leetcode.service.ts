import axios from 'axios';
import { prisma } from '../../config/prisma';

export const fetchLeetcodeSubmissions = async (userId: string, username: string) => {
    const query = `
      query getUserProfile($username: String!) {
        matchedUser(username: $username) {
          submitStats: submitStatsGlobal {
            acSubmissionNum { difficulty count }
          }
        }
      }
    `;
    
    const res = await axios.post('https://leetcode.com/graphql', {
        query,
        variables: { username }
    });
    
    const stats = res.data?.data?.matchedUser?.submitStats?.acSubmissionNum;
    if(!stats) return;

    // Simulate bulk submission logs based on total stats
    const diffMap = { "All": 0, "Easy": 1, "Medium": 2, "Hard": 3 };
    for (const stat of stats) {
        if (stat.difficulty === "All" || stat.count === 0) continue;
        
        const existing = await prisma.submission.findFirst({
            where: { userId, platform: 'LEETCODE', problemId: `LC-AGG-${stat.difficulty}` }
        });
        if (existing) continue;

        await prisma.submission.create({
            data: {
                userId,
                platform: 'LEETCODE',
                problemId: `LC-AGG-${stat.difficulty}`,
                problemName: `${stat.difficulty} Problem Aggregation`,
                difficulty: stat.difficulty.toUpperCase(),
                topics: ['Algorithms'],
                status: 'ACCEPTED',
                language: 'CPP',
                submittedAt: new Date()
            }
        });
    }
};
