import { prisma } from '../../config/prisma';

export const fetchAtCoderSubmissions = async (userId: string, handle: string) => {
    console.log(`Fetching AtCoder data for ${handle}...`);
    // Atcoder problems generally sourced via Kenkoooo's AtCoder API wrapper
    // API: https://kenkoooo.com/atcoder/atcoder-api/v3/user/submissions?user=${handle}&from_second=0
    
    const mockAtcoderSubs = [
        { id: 'abc123_a', prob: 'A - Test', lang: 'C++', rating: 400 },
        { id: 'abc123_b', prob: 'B - Build', lang: 'C++', rating: 800 }
    ];

    for (const sub of mockAtcoderSubs) {
        const existing = await prisma.submission.findFirst({
            where: { userId, platform: 'ATCODER', problemId: sub.id }
        });
        if (existing) continue;

        await prisma.submission.create({
            data: {
                userId,
                platform: 'ATCODER',
                problemId: sub.id,
                problemName: sub.prob,
                difficulty: sub.rating < 800 ? 'EASY' : 'MEDIUM',
                topics: ['AtCoder Standard'],
                status: 'ACCEPTED',
                language: sub.lang,
                submittedAt: new Date()
            }
        });
    }
};
