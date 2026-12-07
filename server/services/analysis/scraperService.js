import { chromium } from "playwright";
import Browserbase from "@browserbasehq/sdk";

const browserbase = new Browserbase({
  apiKey: process.env.BROWSERBASE_API_KEY,
});

/* -------------------------------------------------- */
/* Retry helper — retries transient scrape failures   */
/* -------------------------------------------------- */
async function withRetry(fn, { retries = 3, baseDelayMs = 2000 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastErr = err;

      const status =
        err?.statusCode ??
        err?.status ??
        Number(err?.message?.match(/HTTP (\d{3})/)?.[1]);

      const retryable = status === 429 || status === 502 || status === 503 || status === 504;
      if (!retryable || attempt === retries) throw err;

      const delay = err?.retryAfterMs ?? baseDelayMs * 2 ** attempt;
      console.warn(
        `[SCRAPER] ${status} — attempt ${attempt + 1}/${retries} failed, retrying in ${delay}ms`
      );
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

/* -------------------------------------------------- */
/* Single scrape attempt (one Browserbase session)    */
/* -------------------------------------------------- */
async function scrapeOnce(url) {
  let browser;

  if (!process.env.BROWSERBASE_API_KEY) {
    throw new Error("BROWSERBASE_API_KEY is not configured");
  }

  try {
    // 1. New session for every attempt (rate limits are per session/IP)
    const session = await browserbase.sessions.create({
      browserSettings: { blockAds: true },
    });

    console.log(`[SCRAPER] Browserbase session created: ${session.id}`);

    browser = await chromium.connectOverCDP(session.connectUrl);

    const context = browser.contexts()[0];
    if (!context) throw new Error("Browser context not found");

    const page = context.pages()[0] || (await context.newPage());
    page.setDefaultNavigationTimeout(30000);

    // 2. Navigate
    const startTime = Date.now();
    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    const loadTime = Date.now() - startTime;

    if (!response) {
      throw new Error("Website navigation returned no response");
    }

    const status = response.status();

    // 3. Handle non-2xx
    if (status === 429) {
      const retryAfterHeader = response.headers()["retry-after"];
      const retryAfterMs = retryAfterHeader
        ? parseInt(retryAfterHeader, 10) * 1000
        : undefined;

      const err = new Error(`Website returned HTTP 429`);
      err.statusCode = 429;
      if (retryAfterMs && !Number.isNaN(retryAfterMs)) {
        err.retryAfterMs = Math.min(retryAfterMs, 15000); // cap at 15s
      }
      throw err;
    }
    if (status >= 500) {
      const err = new Error(`Website returned HTTP ${status}`);
      err.statusCode = status;
      throw err;
    }
    if (status >= 400) {
      const err = new Error(`Website returned HTTP ${status}`);
      err.statusCode = status;
      throw err; // 4xx (403, 404) — not retryable
    }

    await page.waitForTimeout(1500);

    // 4. Extract SEO info (unchanged)
    const scrapedData = await page.evaluate(() => {
      const getMeta = (name) => {
        const element =
          document.querySelector(`meta[name="${name}"]`) ||
          document.querySelector(`meta[property="${name}"]`);
        return element?.getAttribute("content") || "";
      };

      const metaData = {
        title: document.title || "",
        description: getMeta("description"),
        canonical:
          document.querySelector('link[rel="canonical"]')?.href || "",
        robots: getMeta("robots"),
        ogTitle: getMeta("og:title"),
        ogDescription: getMeta("og:description"),
        ogImage: getMeta("og:image"),
        twitterCard: getMeta("twitter:card"),
        viewport: getMeta("viewport"),
        charset:
          document.querySelector("meta[charset]")?.getAttribute("charset") ||
          "",
      };

      const h1Elements = document.querySelectorAll("h1");
      const h1Texts = Array.from(h1Elements).map(
        (element) => element.textContent?.trim() || ""
      );

      const headings = {
        h1: document.querySelectorAll("h1").length,
        h2: document.querySelectorAll("h2").length,
        h3: document.querySelectorAll("h3").length,
        h4: document.querySelectorAll("h4").length,
        h5: document.querySelectorAll("h5").length,
        h6: document.querySelectorAll("h6").length,
        h1Texts,
      };

      const allLinks = Array.from(
        document.querySelectorAll("a[href]")
      ).map((element) => element.href);

      const currentHost = window.location.hostname;
      let internalLinks = 0;
      let externalLinks = 0;

      allLinks.forEach((href) => {
        try {
          const linkUrl = new URL(href);
          if (!["http:", "https:"].includes(linkUrl.protocol)) return;
          if (linkUrl.hostname === currentHost) internalLinks++;
          else externalLinks++;
        } catch {
          /* ignore */
        }
      });

      const links = {
        internal: internalLinks,
        external: externalLinks,
        broken: 0,
        total: internalLinks + externalLinks,
      };

      const allImages = Array.from(document.querySelectorAll("img"));
      const missingAlt = allImages.filter(
        (image) => !image.alt || !image.alt.trim()
      ).length;

      const images = {
        total: allImages.length,
        missingAlt,
        withAlt: allImages.length - missingAlt,
      };

      const bodyText = document.body?.innerText || "";
      const wordCount = bodyText.split(/\s+/).filter(Boolean).length;

      const pageSize = new Blob([document.documentElement.outerHTML]).size;

      return {
        metaData,
        headings,
        links,
        images,
        bodyText: bodyText.substring(0, 3000),
        wordCount,
        pageSize,
      };
    });

    console.log(`[SCRAPER] Successfully scraped: ${url}`);

    return {
      success: true,
      data: {
        ...scrapedData,
        loadTime,
        statusCode: status,
        url: page.url(),
      },
    };
  } finally {
    if (browser) {
      try {
        await browser.close();
        console.log("[SCRAPER] Browser session closed");
      } catch (error) {
        console.error("[SCRAPER] Browser close failed:", error.message);
      }
    }
  }
}

/* -------------------------------------------------- */
/* Public API — wraps scrapeOnce in retry logic       */
/* -------------------------------------------------- */
export const scrapeUrl = async (url) => {
  try {
    return await withRetry(() => scrapeOnce(url), {
      retries: 3,
      baseDelayMs: 2000, // 2s, 4s, 8s
    });
  } catch (error) {
    // Map status codes to friendly user messages
    const status = error?.statusCode ?? Number(error?.message?.match(/HTTP (\d{3})/)?.[1]);

    let message = error?.message || "Website scraping failed";

    if (status === 429) {
      message = "The website is rate-limiting requests. Please try again in a few minutes.";
    } else if (status === 403) {
      message = "The website blocked the scraper (403). It may have bot protection.";
    } else if (status === 404) {
      message = "The page was not found (404). Check the URL.";
    } else if (status >= 500) {
      message = "The website is having server issues. Try again later.";
    } else if (
      error?.message?.includes("timeout") ||
      error?.message?.includes("Timeout")
    ) {
      message = "The website took too long to load. Try again or check the URL.";
    }

    console.error("[SCRAPER] Error:", error.stack || error.message);

    return {
      success: false,
      message,
      statusCode: status ?? null,
    };
  }
};