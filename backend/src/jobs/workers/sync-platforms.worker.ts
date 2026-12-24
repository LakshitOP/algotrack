import { prisma } from '../../config/prisma';
import { fetchCodeforcesSubmissions } from '../../services/platforms/codeforces.service';
import { fetchLeetcodeSubmissions } from '../../services/platforms/leetcode.service';
import { fetchCodeChefSubmissions } from '../../services/platforms/codechef.service';
import { fetchAtCoderSubmissions } from '../../services/platforms/atcoder.service';
import { fetchCsesSubmissions } from '../../services/platforms/cses.service';
import { fetchGfgSubmissions } from '../../services/platforms/gfg.service';
import { computeGlobalRating } from '../../services/rating.service';

export const syncPlatformData = async (userId: string) => {
    console.log(`[Worker] Starting sync for user ${userId}`);
    const profiles = await prisma.platformProfile.findMany({ where: { userId } });
    
    for (const profile of profiles) {
        try {
            let result: { rating?: number } | void = undefined;
            
            if (profile.platform === 'CODEFORCES') {
                 result = await fetchCodeforcesSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'LEETCODE') {
                 result = await fetchLeetcodeSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'CODECHEF') {
                 result = await fetchCodeChefSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'ATCODER') {
                 result = await fetchAtCoderSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'CSES') {
                 result = await fetchCsesSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'GEEKSFORGEEKS') {
                 result = await fetchGfgSubmissions(userId, profile.platformUsername);
            }
            
            const newRating = result && result.rating ? result.rating : profile.platformRating;

            await prisma.platformProfile.update({
                where: { id: profile.id },
                data: { lastSyncedAt: new Date(), platformRating: newRating }
            });
        } catch(e) {
            console.error(`[Worker] Failed to sync ${profile.platform} for ${userId}`, e);
        }
    }
    
    // Recalibrate universal rating based on newly scraped DB entries
    const globalR = await computeGlobalRating(userId);
    console.log(`[Worker] Finished sync. New global rating for ${userId}: ${globalR}`);
};
