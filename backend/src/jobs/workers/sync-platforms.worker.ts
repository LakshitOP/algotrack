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
            if (profile.platform === 'CODEFORCES') {
                 await fetchCodeforcesSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'LEETCODE') {
                 await fetchLeetcodeSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'CODECHEF') {
                 await fetchCodeChefSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'ATCODER') {
                 await fetchAtCoderSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'CSES') {
                 await fetchCsesSubmissions(userId, profile.platformUsername);
            } else if (profile.platform === 'GEEKSFORGEEKS') {
                 await fetchGfgSubmissions(userId, profile.platformUsername);
            }
            
            await prisma.platformProfile.update({
                where: { id: profile.id },
                data: { lastSyncedAt: new Date(), platformRating: profile.platformRating + 5 } // Simulation bump
            });
        } catch(e) {
            console.error(`[Worker] Failed to sync ${profile.platform} for ${userId}`, e);
        }
    }
    
    // Recalibrate universal rating based on newly scraped DB entries
    const globalR = await computeGlobalRating(userId);
    console.log(`[Worker] Finished sync. New global rating for ${userId}: ${globalR}`);
};
