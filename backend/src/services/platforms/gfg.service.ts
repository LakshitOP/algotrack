import { prisma } from '../../config/prisma';

export const fetchGfgSubmissions = async (userId: string, handle: string) => {
    console.log(`Fetching GeeksforGeeks data for ${handle}...`);
    
    // GFG relies heavily on standard parsing of their profile pages.
    const mockGfg = [
        { id: 'gfg1', name: 'Check for BST', diff: 'MEDIUM' },
        { id: 'gfg2', name: 'Find duplicates', diff: 'EASY' }
    ];

    for (const sub of mockGfg) {
        const existing = await prisma.submission.findFirst({
            where: { userId, platform: 'GEEKSFORGEEKS', problemId: sub.id }
        });
        if (existing) continue;

        await prisma.submission.create({
            data: {
                userId,
                platform: 'GEEKSFORGEEKS',
                problemId: sub.id,
                problemName: sub.name,
                difficulty: sub.diff.toUpperCase(),
                topics: ['Data Structures'],
                status: 'ACCEPTED',
                language: 'Java',
                submittedAt: new Date()
            }
        });
    }
};
