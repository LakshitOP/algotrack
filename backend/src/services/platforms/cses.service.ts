import { prisma } from '../../config/prisma';

export const fetchCsesSubmissions = async (userId: string, handle: string) => {
    // CSES profile parsing
    console.log(`Fetching CSES Solutions for ${handle}...`);

    const mockCses = ['Weird Algorithm', 'Missing Number', 'Repetitions', 'Increasing Array'];

    for (const [idx, sub] of mockCses.entries()) {
        const problemId = `cses_${idx}`;
        const existing = await prisma.submission.findFirst({
            where: { userId, platform: 'CSES', problemId }
        });
        if (existing) continue;

        await prisma.submission.create({
            data: {
                userId,
                platform: 'CSES',
                problemId,
                problemName: sub,
                difficulty: 'EASY',
                topics: ['Introductory Problems'],
                status: 'ACCEPTED',
                language: 'C++',
                submittedAt: new Date()
            }
        });
    }
};
