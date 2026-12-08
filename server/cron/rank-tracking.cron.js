import cron from "node-cron";
import KeywordTracking from "../models/keywordTracking.js";
import { keywordTracking } from "../services/rank-tracker/keyword-tracking.service.js";

const CONCURRENCY = 3;
const BATCH_DELAY_MS = 2000;

let isTrackingRunning = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function processTracking(tracking) {
  try {
    tracking.status = "checking";
    await tracking.save();

    const result = await keywordTracking(tracking);

    if (!result) {
      throw new Error("keywordTracking returned no result");
    }

    tracking.status = "completed";
    tracking.lastChecked = new Date();
    await tracking.save();

    console.log(`[CRON] Successfully tracked: ${tracking.keyword}`);

    return result;
  } catch (error) {
    console.error(
      `[CRON] Failed tracking ${tracking.keyword}:`,
      error.message
    );

    try {
      await KeywordTracking.updateOne(
        { _id: tracking._id },
        {
          $set: {
            status: "failed",
            lastChecked: new Date(),
          },
        }
      );
    } catch (saveError) {
      console.error(
        `[CRON] Failed to update ${tracking.keyword}:`,
        saveError.message
      );
    }

    return null;
  }
}

async function processBatch(trackings) {
  for (let i = 0; i < trackings.length; i += CONCURRENCY) {
    const batch = trackings.slice(i, i + CONCURRENCY);

    await Promise.all(
      batch.map((tracking) => processTracking(tracking))
    );

    if (i + CONCURRENCY < trackings.length) {
      await sleep(BATCH_DELAY_MS);
    }
  }
}

async function runDailyTracking() {
  if (isTrackingRunning) {
    console.log("[CRON] Previous tracking job is still running. Skipping.");
    return;
  }

  isTrackingRunning = true;

  try {
    console.log("[CRON] Starting daily rank tracking...");

    const activeTrackings = await KeywordTracking.find({
      active: true,
    });

    console.log(`[CRON] Found ${activeTrackings.length} active keywords`);

    if (activeTrackings.length === 0) return;

    await processBatch(activeTrackings);

    console.log("[CRON] Daily rank tracking completed.");
  } catch (error) {
    console.error("[CRON] Rank tracking failed:", error);
  } finally {
    isTrackingRunning = false;
  }
}

export function startRankTrackingCron() {
  cron.schedule("0 6 * * *", runDailyTracking, {
    timezone: "Asia/Dhaka",
  });

  console.log("[CRON] Rank tracking scheduled for 6:00 AM Asia/Dhaka");
}