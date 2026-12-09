import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { chromium } from "playwright";
import Browserbase from "@browserbasehq/sdk";

// ---- Tuning knobs ----
const MAX_CRAWL_PAGES = 10;             // 10-page audit (~2 min)
const MAX_SITEMAPS = 5;                 // enough to discover 10 pages
const NAVIGATION_TIMEOUT_MS = 20000;
const SESSION_API_TIMEOUT_SECONDS = 300; // 5 min — comfortable for 10 pages

const browserbase = new Browserbase({
  apiKey: process.env.BROWSERBASE_API_KEY,
});

const blockedIpv4Addresses = new BlockList();
[
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
].forEach(([address, prefix]) => blockedIpv4Addresses.addSubnet(address, prefix, "ipv4"));

const blockedIpv6Addresses = new BlockList();
[
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8],
  ["2001:db8::", 32],
].forEach(([address, prefix]) => blockedIpv6Addresses.addSubnet(address, prefix, "ipv6"));

function isPublicAddress(address) {
  const version = isIP(address);
  if (!version) return false;
  const blockedAddresses =
    version === 4 ? blockedIpv4Addresses : blockedIpv6Addresses;
  return !blockedAddresses.check(address, version === 4 ? "ipv4" : "ipv6");
}

export async function assertPublicUrl(value) {
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    ["metadata", "metadata.google.internal", "instance-data"].includes(hostname)
  ) {
    throw new Error("The requested host is not publicly accessible");
  }

  if (isIP(hostname)) {
    if (!isPublicAddress(hostname)) {
      throw new Error("The requested host is not publicly accessible");
    }
    return;
  }

  const addresses = await lookup(hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(({ address }) => !isPublicAddress(address))) {
    throw new Error("The requested host is not publicly accessible");
  }
}

export function normalizeCrawlUrl(value, baseUrl, allowedHosts) {
  try {
    const url = new URL(value, baseUrl);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !allowedHosts.has(url.hostname.toLowerCase()) ||
      url.username ||
      url.password ||
      /\.(?:avif|css|gif|ico|jpe?g|js|mp[34]|pdf|png|svg|webp|woff2?|zip)$/i.test(url.pathname)
    ) {
      return null;
    }

    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

export function aggregateCrawledPages(pages, url) {
  const successfulPages = pages.filter((page) => page.success);
  if (!successfulPages.length) {
    throw new Error("No pages could be crawled successfully");
  }

  const sum = (getValue) => successfulPages.reduce((total, page) => total + getValue(page), 0);
  const count = successfulPages.length;
  const rootPage =
    successfulPages.find((page) => new URL(page.url).pathname === "/") ??
    successfulPages[0];
  const totalLinks = sum((page) => page.links.total);

  return {
    url,
    statusCode: rootPage.statusCode,
    pageCount: pages.length,
    successfulPageCount: count,
    failedPageCount: pages.length - count,
    metaData: rootPage.metaData,
    headings: {
      h1: sum((page) => page.headings.h1),
      h2: sum((page) => page.headings.h2),
      h3: sum((page) => page.headings.h3),
      h4: sum((page) => page.headings.h4),
      h5: sum((page) => page.headings.h5),
      h6: sum((page) => page.headings.h6),
      h1Texts: successfulPages.flatMap((page) => page.headings.h1Texts).slice(0, 50),
    },
    links: {
      internal: sum((page) => page.links.internal),
      external: sum((page) => page.links.external),
      broken: null,
      total: totalLinks,
    },
    images: {
      total: sum((page) => page.images.total),
      missingAlt: sum((page) => page.images.missingAlt),
      withAlt: sum((page) => page.images.withAlt),
    },
    loadTime: Math.round(sum((page) => page.loadTime) / count),
    pageSize: Math.round(sum((page) => page.pageSize) / count),
    wordCount: sum((page) => page.wordCount),
    bodyText: successfulPages.map((page) => page.bodyText).join("\n").slice(0, 50000),
    pages,
  };
}

function getAllowedHosts(hostname) {
  const host = hostname.toLowerCase();
  const rootHost = host.startsWith("www.") ? host.slice(4) : host;
  return new Set([rootHost, `www.${rootHost}`]);
}

async function readSitemapLocations(page, sitemapUrl) {
  try {
    const response = await page.goto(sitemapUrl, {
      waitUntil: "domcontentloaded",
      timeout: 10000,
    });
    if (!response || !response.ok()) return [];

    return await page.evaluate((maxUrls) =>
      Array.from(document.getElementsByTagName("*"))
        .filter((element) => element.localName.toLowerCase() === "loc")
        .map((element) => element.textContent?.trim() || "")
        .filter(Boolean)
        .slice(0, maxUrls), MAX_CRAWL_PAGES);
  } catch {
    return [];
  }
}

async function discoverSitemapUrls(page, origin, allowedHosts) {
  const robotsUrl = new URL("/robots.txt", origin).href;
  let sitemapUrls = [new URL("/sitemap.xml", origin).href];

  try {
    const response = await page.goto(robotsUrl, {
      waitUntil: "domcontentloaded",
      timeout: 10000,
    });
    if (response?.ok()) {
      const robotsText = await page.locator("body").innerText();
      const robotsSitemaps = robotsText
        .split(/\r?\n/)
        .filter((line) => /^sitemap\s*:/i.test(line))
        .map((line) => line.replace(/^sitemap\s*:/i, "").trim());
      sitemapUrls = [...robotsSitemaps, ...sitemapUrls];
    }
  } catch {
    // Sitemap discovery is optional; linked pages can still be crawled.
  }

  const sitemapQueue = [...new Set(sitemapUrls)];
  const visitedSitemaps = new Set();
  const discoveredUrls = new Set();

  while (sitemapQueue.length && visitedSitemaps.size < MAX_SITEMAPS) {
    const sitemapUrl = normalizeCrawlUrl(sitemapQueue.shift(), origin, allowedHosts);
    if (!sitemapUrl || visitedSitemaps.has(sitemapUrl)) continue;
    visitedSitemaps.add(sitemapUrl);

    const locations = await readSitemapLocations(page, sitemapUrl);
    for (const location of locations) {
      const normalizedUrl = normalizeCrawlUrl(location, origin, allowedHosts);
      if (!normalizedUrl) continue;

      if (/\.xml(?:\.gz)?(?:$|\?)/i.test(normalizedUrl)) {
        sitemapQueue.push(normalizedUrl);
      } else {
        discoveredUrls.add(normalizedUrl);
      }

      if (discoveredUrls.size >= MAX_CRAWL_PAGES) break;
    }
  }

  return [...discoveredUrls];
}

async function extractPageData(page, allowedHosts) {
  return page.evaluate((permittedHosts) => {
    const getMeta = (name) => {
      const element =
        document.querySelector(`meta[name="${name}"]`) ||
        document.querySelector(`meta[property="${name}"]`);
      return element?.getAttribute("content") || "";
    };

    const metaData = {
      title: document.title || "",
      description: getMeta("description"),
      canonical: document.querySelector('link[rel="canonical"]')?.href || "",
      robots: getMeta("robots"),
      ogTitle: getMeta("og:title"),
      ogDescription: getMeta("og:description"),
      ogImage: getMeta("og:image"),
      twitterCard: getMeta("twitter:card"),
      viewport: getMeta("viewport"),
      charset: document.querySelector("meta[charset]")?.getAttribute("charset") || "",
    };

    const h1Elements = document.querySelectorAll("h1");
    const headings = {
      h1: h1Elements.length,
      h2: document.querySelectorAll("h2").length,
      h3: document.querySelectorAll("h3").length,
      h4: document.querySelectorAll("h4").length,
      h5: document.querySelectorAll("h5").length,
      h6: document.querySelectorAll("h6").length,
      h1Texts: Array.from(h1Elements).map((element) => element.textContent?.trim() || ""),
    };

    const internalUrls = [];
    let internal = 0;
    let external = 0;
    document.querySelectorAll("a[href]").forEach((element) => {
      try {
        const linkUrl = new URL(element.href);
        if (!["http:", "https:"].includes(linkUrl.protocol)) return;
        if (permittedHosts.includes(linkUrl.hostname.toLowerCase())) {
          internal++;
          if (internalUrls.length < 500) internalUrls.push(linkUrl.href);
        } else {
          external++;
        }
      } catch {
        // Ignore invalid links.
      }
    });

    const allImages = Array.from(document.querySelectorAll("img"));
    const missingAlt = allImages.filter((image) => !image.alt || !image.alt.trim()).length;
    const bodyText = document.body?.innerText || "";

    return {
      metaData,
      headings,
      links: { internal, external, broken: null, total: internal + external },
      images: {
        total: allImages.length,
        missingAlt,
        withAlt: allImages.length - missingAlt,
      },
      bodyText: bodyText.substring(0, 3000),
      wordCount: bodyText.split(/\s+/).filter(Boolean).length,
      pageSize: new Blob([document.documentElement.outerHTML]).size,
      internalUrls,
    };
  }, [...allowedHosts]);
}

// async function scrapeOnce(url, hostname, allowedHosts) {
//   let browser;

//   if (!process.env.BROWSERBASE_API_KEY) {
//     throw new Error("BROWSERBASE_API_KEY is not configured");
//   }

//   try {

//     const session = await browserbase.sessions.create({
//       api_timeout: SESSION_API_TIMEOUT_SECONDS,
//       browserSettings: {
//         allowedDomains: [...allowedHosts],
//         blockAds: true,
//       },
//     });

//     console.log(`[SCRAPER] Browserbase session created: ${session.id}`);
//     browser = await chromium.connectOverCDP(session.connectUrl);

//     const context = browser.contexts()[0];
//     if (!context) throw new Error("Browser context not found");

//     const page = context.pages()[0] || (await context.newPage());
//     page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);
//     const publicHostChecks = new Map();
//     await page.route("**/*", async (route) => {
//       const request = route.request();
//       let targetUrl;
//       try {
//         targetUrl = new URL(request.url());
//       } catch {
//         return route.abort();
//       }

//       if (["http:", "https:"].includes(targetUrl.protocol)) {
//         const requestHostname = targetUrl.hostname.toLowerCase();
//         if (!publicHostChecks.has(requestHostname)) {
//           publicHostChecks.set(
//             requestHostname,
//             assertPublicUrl(targetUrl.href).then(() => true).catch(() => false)
//           );
//         }
//         if (!(await publicHostChecks.get(requestHostname))) return route.abort();
//       }

//       if (
//         request.isNavigationRequest() &&
//         request.frame() === page.mainFrame() &&
//         !allowedHosts.has(targetUrl.hostname.toLowerCase())
//       ) {
//         return route.abort();
//       }
//       return route.continue();
//     });

//     const origin = `${new URL(url).protocol}//${hostname}`;
//     const rootUrl = new URL("/", origin).href;
//     const firstPage = await scrapePage(page, rootUrl, allowedHosts, true);
//     const crawledPages = [firstPage];
//     const queuedUrls = new Set([rootUrl, firstPage.url]);
//     const queue = [];

//     // Seed the queue: the requested URL + sitemap-discovered URLs
//     for (const candidate of [url, ...(await discoverSitemapUrls(page, origin, allowedHosts))]) {
//       const normalizedUrl = normalizeCrawlUrl(candidate, origin, allowedHosts);
//       if (normalizedUrl && !queuedUrls.has(normalizedUrl)) {
//         queuedUrls.add(normalizedUrl);
//         queue.push(normalizedUrl);
//       }
//     }

//     // Also seed from the root page's internal links
//     for (const internalUrl of firstPage.internalUrls) {
//       const normalizedUrl = normalizeCrawlUrl(internalUrl, origin, allowedHosts);
//       if (normalizedUrl && !queuedUrls.has(normalizedUrl)) {
//         queuedUrls.add(normalizedUrl);
//         queue.push(normalizedUrl);
//       }
//     }

//     // Count ONLY successful pages toward the 10-page limit
//     let successfulPages = 1;

//     while (queue.length && successfulPages < MAX_CRAWL_PAGES) {
//       const nextUrl = queue.shift();

//       // Skip URLs we've already crawled
//       if (crawledPages.some((p) => p.url === nextUrl)) continue;

//       const result = await scrapePage(page, nextUrl, allowedHosts, false);

//       // If the result redirected to an already-crawled URL, don't count it
//       if (result.success && crawledPages.some((p) => p.url === result.url)) {
//         queuedUrls.add(result.url);
//         continue;
//       }

//       crawledPages.push(result);
//       queuedUrls.add(result.url);

//       // Failure doesn't count toward the 10-success target
//       if (!result.success) continue;

//       successfulPages++;

//       // Enqueue new internal links discovered on this page
//       for (const internalUrl of result.internalUrls) {
//         const normalizedUrl = normalizeCrawlUrl(internalUrl, origin, allowedHosts);
//         if (
//           normalizedUrl &&
//           !queuedUrls.has(normalizedUrl) &&
//           queuedUrls.size < MAX_CRAWL_PAGES * 10
//         ) {
//           queuedUrls.add(normalizedUrl);
//           queue.push(normalizedUrl);
//         }
//       }
//     }

//     const data = aggregateCrawledPages(crawledPages, url);
//     console.log(
//       `[SCRAPER] Crawled ${data.successfulPageCount}/${data.pageCount} pages on ${hostname} (limit: ${MAX_CRAWL_PAGES} successful)`
//     );
//     return { success: true, data };
//   } finally {
//     if (browser) {
//       try {
//         await browser.close();
//         console.log("[SCRAPER] Browser session closed");
//       } catch (error) {
//         console.error("[SCRAPER] Browser close failed:", error.message);
//       }
//     }
//   }
// }

async function scrapeOnce(url, hostname, allowedHosts) {
  let browser;
  let session;

  if (!process.env.BROWSERBASE_API_KEY) {
    throw new Error("BROWSERBASE_API_KEY is not configured");
  }

  try {
    console.log(`[SCRAPER] Creating Browserbase session for ${hostname}`);

    session = await browserbase.sessions.create({
      api_timeout: SESSION_API_TIMEOUT_SECONDS,
      browserSettings: {
        allowedDomains: [...allowedHosts],
        blockAds: true,
      },
    });

    console.log(`[SCRAPER] Browserbase session created: ${session.id}`);

    browser = await chromium.connectOverCDP(session.connectUrl);

    const context = browser.contexts()[0];

    if (!context) {
      throw new Error("Browser context not found");
    }

    const page = context.pages()[0] || await context.newPage();

    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);

    // Cache public-host validation to avoid repeated DNS checks.
    const publicHostChecks = new Map();

    await page.route("**/*", async (route) => {
      const request = route.request();
      let targetUrl;

      try {
        targetUrl = new URL(request.url());
      } catch {
        return route.abort();
      }

      if (!["http:", "https:"].includes(targetUrl.protocol)) {
        return route.abort();
      }

      const requestHostname = targetUrl.hostname.toLowerCase();

      if (!publicHostChecks.has(requestHostname)) {
        publicHostChecks.set(
          requestHostname,
          assertPublicUrl(targetUrl.href)
            .then(() => true)
            .catch(() => false)
        );
      }

      const isPublic = await publicHostChecks.get(requestHostname);

      if (!isPublic) {
        return route.abort();
      }

      // Restrict top-level navigation to allowed hosts.
      if (
        request.isNavigationRequest() &&
        request.frame() === page.mainFrame() &&
        !allowedHosts.has(requestHostname)
      ) {
        return route.abort();
      }

      return route.continue();
    });

    const origin = `${new URL(url).protocol}//${hostname}`;
    const rootUrl = new URL("/", origin).href;

    // Scrape homepage first.
    const firstPage = await scrapePage(
      page,
      rootUrl,
      allowedHosts,
      true
    );

    const crawledPages = [firstPage];
    const queuedUrls = new Set([rootUrl, firstPage.url]);
    const queue = [];

    // Discover sitemap URLs.
    const sitemapUrls = await discoverSitemapUrls(
      page,
      origin,
      allowedHosts
    );

    // Seed queue with requested URL and sitemap URLs.
    for (const candidate of [url, ...sitemapUrls]) {
      const normalizedUrl = normalizeCrawlUrl(
        candidate,
        origin,
        allowedHosts
      );

      if (normalizedUrl && !queuedUrls.has(normalizedUrl)) {
        queuedUrls.add(normalizedUrl);
        queue.push(normalizedUrl);
      }
    }

    // Seed queue with homepage internal links.
    for (const internalUrl of firstPage.internalUrls || []) {
      const normalizedUrl = normalizeCrawlUrl(
        internalUrl,
        origin,
        allowedHosts
      );

      if (normalizedUrl && !queuedUrls.has(normalizedUrl)) {
        queuedUrls.add(normalizedUrl);
        queue.push(normalizedUrl);
      }
    }

    // Count successful pages toward the crawl limit.
    let successfulPages = firstPage.success ? 1 : 0;

    while (
      queue.length > 0 &&
      successfulPages < MAX_CRAWL_PAGES
    ) {
      const nextUrl = queue.shift();

      // Skip already-crawled URLs.
      if (crawledPages.some((page) => page.url === nextUrl)) {
        continue;
      }

      const result = await scrapePage(
        page,
        nextUrl,
        allowedHosts,
        false
      );

      // Avoid duplicate pages caused by redirects.
      if (
        result.success &&
        crawledPages.some((page) => page.url === result.url)
      ) {
        continue;
      }

      crawledPages.push(result);

      if (!result.success) {
        continue;
      }

      successfulPages++;

      // Discover additional internal links.
      for (const internalUrl of result.internalUrls || []) {
        const normalizedUrl = normalizeCrawlUrl(
          internalUrl,
          origin,
          allowedHosts
        );

        if (
          normalizedUrl &&
          !queuedUrls.has(normalizedUrl) &&
          queuedUrls.size < MAX_CRAWL_PAGES * 10
        ) {
          queuedUrls.add(normalizedUrl);
          queue.push(normalizedUrl);
        }
      }
    }

    const data = aggregateCrawledPages(crawledPages, url);

    console.log(
      `[SCRAPER] Crawled ${data.successfulPageCount}/${data.pageCount} pages on ${hostname} (limit: ${MAX_CRAWL_PAGES} successful)`
    );

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error(
      `[SCRAPER] Scraping failed for ${hostname}:`,
      error.message
    );

    throw error;
  } finally {
    if (browser) {
      try {
        await browser.close();
        console.log("[SCRAPER] Browser connection closed");
      } catch (error) {
        console.error(
          "[SCRAPER] Browser close failed:",
          error.message
        );
      }
    }

    // Explicitly close the Browserbase session as well.
    if (session?.id) {
      try {
        await browserbase.sessions.update(session.id, {
          status: "REQUEST_RELEASE",
        });

        console.log(`[SCRAPER] Browserbase session released: ${session.id}`);
      } catch (error) {
        console.error(
          "[SCRAPER] Browserbase session release failed:",
          error.message
        );
      }
    }
  }
}


async function scrapePage(page, url, allowedHosts, required) {
  try {
    await assertPublicUrl(url);
    const startTime = Date.now();

    // 1. Navigate and wait for network to settle
    let response;
    try {
      response = await page.goto(url, {
        waitUntil: "domcontentloaded",
        timeout: NAVIGATION_TIMEOUT_MS,
      });
    } catch (navError) {
      // Some pages navigate-then-redirect; retry once on the final URL
      const finalUrl = page.url();
      if (finalUrl && finalUrl !== url && !finalUrl.startsWith("about:")) {
        response = await page.goto(finalUrl, {
          waitUntil: "domcontentloaded",
          timeout: NAVIGATION_TIMEOUT_MS,
        });
      } else {
        throw navError;
      }
    }

    if (!response) throw new Error("Website navigation returned no response");

    // 2. Wait for any client-side redirect to settle
    await page
      .waitForLoadState("networkidle", { timeout: 8000 })
      .catch(() => {
        // networkidle timeout is fine — proceed with what we have
      });

    // 3. Give JS frameworks a brief moment to hydrate
    await page.waitForTimeout(500);

    const loadTime = Date.now() - startTime;
    const statusCode = response.status();

    if (statusCode >= 400) {
      const error = new Error(`Website returned HTTP ${statusCode}`);
      error.statusCode = statusCode;
      throw error;
    }

    const contentType = response.headers()["content-type"] || "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml+xml")) {
      throw new Error("The URL did not return an HTML page");
    }

    // 4. Extract data with retry on "execution context destroyed"
    let extracted;
    let attempts = 0;
    const maxAttempts = 3;

    while (attempts < maxAttempts) {
      try {
        // Re-check the URL is stable before evaluating
        await page.waitForLoadState("domcontentloaded", { timeout: 5000 }).catch(() => {});
        extracted = await extractPageData(page, allowedHosts);
        break;
      } catch (extractError) {
        const msg = extractError?.message ?? "";
        const isContextError =
          msg.includes("Execution context was destroyed") ||
          msg.includes("Target closed") ||
          msg.includes("Frame was detached") ||
          msg.includes("Cannot find context");

        if (!isContextError || attempts === maxAttempts - 1) {
          throw extractError;
        }

        attempts++;
        console.warn(`[SCRAPER] Context destroyed, retry ${attempts}/${maxAttempts - 1} for ${url}`);
        await page.waitForTimeout(1000);
      }
    }

    const finalUrl = normalizeCrawlUrl(page.url(), url, allowedHosts);
    if (!finalUrl) throw new Error("Page redirected outside the allowed website host");

    return {
      url: finalUrl,
      success: true,
      statusCode,
      loadTime,
      ...extracted,
    };
  } catch (error) {
    if (required) throw error;
    return {
      url,
      success: false,
      statusCode: error?.statusCode ?? null,
      errorMessage: error?.message || "Page could not be crawled",
      loadTime: null,
      pageSize: null,
      wordCount: null,
      metaData: null,
      headings: null,
      links: null,
      images: null,
      bodyText: "",
      internalUrls: [],
    };
  }
}

async function withRetry(fn, { retries = 3, baseDelayMs = 2000 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const status =
        error?.statusCode ??
        error?.status ??
        Number(error?.message?.match(/HTTP (\d{3})/)?.[1]);
      const retryable = status === 429 || status === 502 || status === 503 || status === 504;
      if (!retryable || attempt === retries) throw error;

      const delay = error?.retryAfterMs ?? baseDelayMs * 2 ** attempt;
      console.warn(`[SCRAPER] ${status} — attempt ${attempt + 1}/${retries} failed, retrying in ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

export const scrapeUrl = async (url) => {
  try {
    const parsedUrl = new URL(url);
    await assertPublicUrl(parsedUrl.href);
    const allowedHosts = getAllowedHosts(parsedUrl.hostname);

    return await withRetry(
      () => scrapeOnce(parsedUrl.href, parsedUrl.hostname, allowedHosts),
      { retries: 3, baseDelayMs: 2000 }
    );
  } catch (error) {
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
    } else if (error?.message?.includes("timeout") || error?.message?.includes("Timeout")) {
      message = "The website took too long to load. Try again or check the URL.";
    }

    console.error("[SCRAPER] Error:", error.stack || error.message);
    return { success: false, message, statusCode: status ?? null };
  }
};