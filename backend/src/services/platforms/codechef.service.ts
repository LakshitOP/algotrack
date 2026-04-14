import axios from 'axios';
import { prisma } from '../../config/prisma';

export const fetchCodeChefSubmissions = async (userId: string, handle: string) => {
    // Official APIs are locked behind partner OAuth, so fetching public profile directly
    // is common. For the prototype, we simulate a standard parsed return.
    console.log(`Fetching CodeChef data for ${handle}...`);
    
    // Fallback Mock Payload to populate DB natively simulating HTML DOM parse results
    const mockCodeChefSubmissions = [
        { name: "START123_A", ext: "CPP", diff: 'EASY', date: new Date() },
        { name: "START123_B", ext: "CPP", diff: 'MEDIUM', date: new Date() },
    ];
    
    for (const sub of mockCodeChefSubmissions) {
        const existing = await prisma.submission.findFirst({
            where: { userId, platform: 'CODECHEF', problemId: sub.name }
        });
        if (existing) continue;

        await prisma.submission.create({
            data: {
                userId,
                platform: 'CODECHEF',
                problemId: sub.name,
                problemName: `CodeChef: ${sub.name}`,
                difficulty: sub.diff,
                topics: ['Math', 'Implementation'],
                status: 'ACCEPTED',
                language: sub.ext,
                submittedAt: sub.date
            }
        });
    }
};
