// server/services/rank-tracker/rankTracker.service.js

import { chromium } from "playwright-core";
import Browserbase from "@browserbasehq/sdk";

import {
  appendOrganicResults,
  extractGoogleSerpPage,
  isNonOrganicDomain,
  isTargetDomain,
  normalizeKeyword,
  normalizeTargetDomain,
  resolveGoogleResultUrl,
} from "./serp-extraction.js";

const MAX_PAGES = 3;
const RESULTS_PER_PAGE = 10;
const MAX_COMPETITORS = 10;
const REDIRECT_BATCH_SIZE = 3;
const GOOGLE_SEARCH_URL = "https://www.google.com/search";

/* ------------------------------------------------------------------ *
 * Browserbase client
 * ------------------------------------------------------------------ */

let browserbaseClient;

function getBrowserbaseClient() {
  if (!process.env.BROWSERBASE_API_KEY) {
    throw new Error("BROWSERBASE_API_KEY is not configured");
  }
  browserbaseClient ??= new Browserbase({
    apiKey: process.env.BROWSERBASE_API_KEY,
  });
  return browserbaseClient;
}

/* ------------------------------------------------------------------ *
 * Localization
 * ------------------------------------------------------------------ */

const TLD_TO_GL = {
  bd: "bd",
  uk: "uk",
  in: "in",
  pk: "pk",
  au: "au",
  ca: "ca",
  de: "de",
  fr: "fr",
  jp: "jp",
  sg: "sg",
};

function deriveGlFromDomain(domain) {
  const labels = domain.split(".");
  if (labels.length < 2) return "us";

  const tld = labels[labels.length - 1];
  const secondLevel = labels[labels.length - 2];

  if (secondLevel === "co" && TLD_TO_GL[tld]) return TLD_TO_GL[tld];
  return TLD_TO_GL[tld] || "us";
}

/* ------------------------------------------------------------------ *
 * Block detection / warmup
 * ------------------------------------------------------------------ */

function isGoogleBlockPage(url, title) {
  const u = (url || "").toLowerCase();
  const t = (title || "").toLowerCase();
  return (
    u.includes("consent.google.com") ||
    u.includes("/sorry/") ||
    u.includes("accounts.google.com") ||
    t.includes("unusual traffic") ||
    t.includes("before you continue") ||
    t.includes("i'm not a robot")
  );
}

async function warmupGoogleSession(context) {
  const warmup = await context.newPage();
  try {
    await warmup.goto("https://www.google.com/", {
      waitUntil: "domcontentloaded",
      timeout: 15_000,
    });
    await warmup
      .locator("button#L2AGLb, button:has-text('Accept all')")
      .first()
      .click({ timeout: 3_000 })
      .catch(() => {});
    await warmup.waitForTimeout(800 + Math.floor(Math.random() * 700));
  } catch {
    /* best-effort */
  } finally {
    await warmup.close().catch(() => {});
  }
}

/* ------------------------------------------------------------------ *
 * Session config (proxies only if explicitly enabled)
 * ------------------------------------------------------------------ */

function buildSessionConfig() {
  const config = { api_timeout: 120 };

  if (process.env.BROWSERBASE_PROXIES_ENABLED === "true") {
    config.proxies = true;
    if (process.env.BROWSERBASE_PROXY_COUNTRY) {
      config.region = process.env.BROWSERBASE_PROXY_COUNTRY;
    }
  }

  return config;
}

/* ------------------------------------------------------------------ *
 * Main
 * ------------------------------------------------------------------ */

export async function rankTracker(keyword, targetDomain, dependencies = {}) {
  const cleanKeyword = normalizeKeyword(keyword);
  if (!cleanKeyword) {
    throw new Error("A keyword is required");
  }

  const cleanTarget = normalizeTargetDomain(targetDomain);

  const gl = process.env.GOOGLE_GL || deriveGlFromDomain(cleanTarget);
  const hl = process.env.GOOGLE_HL || "en";

  let session;
  let browser;
  let client;
  let operationError;

  try {
    client = dependencies.browserbaseClient || getBrowserbaseClient();
    const connectToBrowser =
      dependencies.connectToBrowser ||
      ((connectUrl) => chromium.connectOverCDP(connectUrl));

    session = await client.sessions.create(buildSessionConfig());
    browser = await connectToBrowser(session.connectUrl);

    const context = browser.contexts()[0];
    if (!context) {
      throw new Error("Browserbase returned no browser context");
    }

    await warmupGoogleSession(context);

    const page = context.pages()[0] || (await context.newPage());
    page.setDefaultNavigationTimeout(20_000);
    page.setDefaultTimeout(10_000);

    const allResults = [];
    const seenUrls = new Set();
    let targetResult = null;
    let skippedResults = 0;
    let blockedAtPage = null;

    for (let pageIndex = 0; pageIndex < MAX_PAGES; pageIndex++) {
      if (pageIndex > 0) {
        await page.waitForTimeout(1200 + Math.floor(Math.random() * 1500));
      }

      const searchUrl = new URL(GOOGLE_SEARCH_URL);
      searchUrl.searchParams.set("q", cleanKeyword);
      searchUrl.searchParams.set("start", String(pageIndex * RESULTS_PER_PAGE));
      searchUrl.searchParams.set("num", String(RESULTS_PER_PAGE));
      searchUrl.searchParams.set("hl", hl);
      searchUrl.searchParams.set("gl", gl);
      searchUrl.searchParams.set("udm", "14");

      await page.goto(searchUrl.toString(), {
        waitUntil: "domcontentloaded",
        timeout: 20_000,
      });

      await page
        .locator("button#L2AGLb, button:has-text('Accept all')")
        .first()
        .click({ timeout: 3_000 })
        .catch(() => {});

      const pageTitle = await page.title().catch(() => "");
      if (isGoogleBlockPage(page.url(), pageTitle)) {
        blockedAtPage = pageIndex + 1;
        console.warn(
          `Google blocked page ${pageIndex + 1} (url=${page.url()}, title="${pageTitle}"). Stopping.`
        );
        break;
      }

      const hasSearch = await page
        .locator("#search")
        .waitFor({ state: "attached", timeout: 10_000 })
        .then(() => true)
        .catch(() => false);

      if (!hasSearch) {
        blockedAtPage = pageIndex + 1;
        console.warn(
          `#search not found on page ${pageIndex + 1} (url=${page.url()}, title="${pageTitle}"). Stopping.`
        );
        break;
      }

      const serpPage = await page.evaluate(extractGoogleSerpPage);

      if (!serpPage.searchFound) {
        blockedAtPage = pageIndex + 1;
        console.warn(
          `SERP extractor found no #search on page ${pageIndex + 1}. Stopping.`
        );
        break;
      }

      if (serpPage.candidates.length === 0) {
        if (serpPage.noResultsMessage) break;
        console.warn(
          `No verified result cards on page ${pageIndex + 1} (H3 count: ${serpPage.headingCount}). Stopping.`
        );
        blockedAtPage = pageIndex + 1;
        break;
      }

      const pageResults = [];
      const pageSeenUrls = new Set(seenUrls);

      for (
        let offset = 0;
        offset < serpPage.candidates.length;
        offset += REDIRECT_BATCH_SIZE
      ) {
        const batch = serpPage.candidates.slice(
          offset,
          offset + REDIRECT_BATCH_SIZE
        );

        const resolvedBatch = await Promise.allSettled(
          batch.map((candidate) =>
            resolveGoogleResultUrl(candidate.href, {
              requestContext: context.request,
              context,
            })
          )
        );

        for (let i = 0; i < resolvedBatch.length; i++) {
          const resolution = resolvedBatch[i];
          const candidate = batch[i];

          // Google-visible slot: every organic card occupies a slot,
          // even one we can't resolve.
          const slot =
            allResults.length + pageResults.length + skippedResults + 1;

          if (resolution.status === "rejected") {
            console.warn(
              `Unexpected resolver error for "${candidate.title}":`,
              resolution.reason
            );
            skippedResults++;
            continue;
          }

          const destination = resolution.value;

          if (!destination) {
            console.warn(
              `Skipping unresolvable result "${candidate.title}" — slot ${slot} unfilled`
            );
            skippedResults++;
            continue;
          }

          if (isNonOrganicDomain(destination.domain)) {
            // Non-organic: doesn't occupy a Google-visible organic slot.
            continue;
          }

          if (pageSeenUrls.has(destination.url)) continue;
          pageSeenUrls.add(destination.url);

          const result = {
            ...destination,
            title: candidate.title,
            snippet: candidate.snippet,
            position: slot,
            page: pageIndex + 1,
          };

          pageResults.push(result);

          if (!targetResult && isTargetDomain(result.domain, cleanTarget)) {
            targetResult = result;
          }
        }
      }

      appendOrganicResults(pageResults, pageIndex + 1, allResults, seenUrls);

      if (serpPage.noResultsMessage) break;
      if (targetResult && allResults.length >= MAX_COMPETITORS + 1) break;
    }

    const competitors = allResults
      .filter((r) => !isTargetDomain(r.domain, cleanTarget))
      .slice(0, MAX_COMPETITORS)
      .map((r) => ({
        position: r.position,
        url: r.url,
        domain: r.domain,
        title: r.title,
        snippet: r.snippet,
      }));

    const hasUsableData = allResults.length > 0;

    return {
      success: hasUsableData,
      data: hasUsableData
        ? {
            keyword: cleanKeyword,
            targetDomain: cleanTarget,
            gl,
            hl,
            position: targetResult?.position ?? null,
            page: targetResult?.page ?? null,
            title: targetResult?.title ?? "",
            snippet: targetResult?.snippet ?? "",
            competitors,
            totalResultsScanned: allResults.length,
            skippedResults,
            blockedAtPage,
          }
        : undefined,
      message: hasUsableData
        ? undefined
        : `No usable results — Google blocked at page ${
            blockedAtPage ?? "?"
          } (${skippedResults} unresolvable links)`,
    };
  } catch (error) {
    operationError = error instanceof Error ? error : new Error(String(error));
    console.error("Rank tracker service error:", operationError);
    throw operationError;
  } finally {
    const cleanupErrors = [];

    if (browser) {
      try {
        await browser.close();
      } catch (error) {
        cleanupErrors.push(error);
      }
    }

    if (session && client) {
      try {
        await client.sessions.update(session.id, { status: "REQUEST_RELEASE" });
      } catch (error) {
        cleanupErrors.push(error);
      }
    }

    if (cleanupErrors.length > 0) {
      console.error(
        "Rank tracker cleanup error:",
        new AggregateError(cleanupErrors, "Browserbase cleanup failed")
      );
    }
  }
}