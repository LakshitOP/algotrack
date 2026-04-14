// import { Queue, Worker, Job } from 'bullmq';
// import { redisConnection } from '../config/redis';
// import { syncPlatformData } from './workers/sync-platforms.worker';

export const SYNC_QUEUE_NAME = 'platform-sync-queue';

// export const syncQueue = new Queue(SYNC_QUEUE_NAME, { connection: redisConnection });

// MOCK QUEUE TO BYPASS REDIS
export const syncQueue = {
    add: async (name: string, data: any) => {
        console.log(`[Mock Queue] Job ${name} bypassed Redis. Data:`, data);
        // Note: For actual syncing without Redis, you could call syncPlatformData(data.userId) directly here!
    }
};

/*
export const syncWorker = new Worker(SYNC_QUEUE_NAME, async (job: Job) => {
    console.log(`Processing job ${job.id} of type ${job.name}`);
    
    if(job.name === 'sync-user-platforms') {
        const { userId } = job.data;
        await syncPlatformData(userId);
    }
}, { connection: redisConnection });

syncWorker.on('completed', (job) => {
    console.log(`Job ${job.id} has completed successfully`);
});

syncWorker.on('failed', (job, err) => {
    console.log(`Job ${job?.id} failed with error: ${err.message}`);
});
*/
