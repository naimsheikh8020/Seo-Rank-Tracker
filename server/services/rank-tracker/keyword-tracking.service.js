// server/services/rank-tracker/keyword-tracking.service.js

import { rankTracker } from "./rankTracker.service.js";

const MAX_HISTORY = 180;

/* ------------------------------------------------------------------ *
 * UTC day bucketing
 * ------------------------------------------------------------------ */

function utcDayStart(date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
}

function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

export async function keywordTracking(tracking, runRankCheck = rankTracker) {
  try {
    const result = await runRankCheck(tracking.keyword, tracking.domain);

    if (!result?.success || !result.data) {
      throw new Error(
        result?.message || "Ranking check did not return valid results"
      );
    }

    const now = new Date();
    const previousPosition = tracking.currentPosition;
    const currentPosition = result.data.position ?? null;
    const currentPage = result.data.page ?? null;

    const competitors = result.data.competitors ?? [];
    const positionChange =
      previousPosition != null && currentPosition != null
        ? previousPosition - currentPosition
        : null;

    const bestPosition =
      currentPosition != null &&
      (tracking.bestPosition == null || currentPosition < tracking.bestPosition)
        ? currentPosition
        : tracking.bestPosition;

    const today = utcDayStart(now);

    const historyEntry = {
      date: today,
      position: currentPosition,
      page: currentPage,
      title: result.data.title ?? "",
      snippet: result.data.snippet ?? "",
    };

    const history = Array.from(tracking.rankHistory || []);
    const idx = history.findIndex(
      (entry) => toDate(entry.date).getTime() === today.getTime()
    );

    if (idx === -1) history.push(historyEntry);
    else history[idx] = historyEntry;

    history.sort((a, b) => toDate(a.date) - toDate(b.date));

    tracking.currentPosition = currentPosition;
    tracking.currentPage = currentPage;
    tracking.competitors = competitors;
    tracking.lastChecked = now;
    tracking.status = "completed";
    tracking.positionChange = positionChange;
    tracking.bestPosition = bestPosition;
    tracking.rankHistory = history.slice(-MAX_HISTORY);

    await tracking.save();
    return result;
  } catch (error) {
    const rankError = error instanceof Error ? error : new Error(String(error));

    tracking.status = "failed";
    tracking.lastChecked = new Date();

    try {
      await tracking.save();
    } catch (saveError) {
      console.error("Failed to persist tracking failure state:", saveError);
    }

    console.error("Keyword tracking failed:", rankError);
    throw rankError;
  }
}