// server/services/rank-tracker/serp-extraction.js

const GOOGLE_SEARCH_URL = "https://www.google.com/search";

/* ------------------------------------------------------------------ *
 * Keyword normalization
 * ------------------------------------------------------------------ */

export function normalizeKeyword(input) {
  if (typeof input !== "string") return "";
  return input.trim().replace(/\s+/g, " ").toLowerCase();
}

/* ------------------------------------------------------------------ *
 * Hostname / URL helpers
 * ------------------------------------------------------------------ */

function normalizeHostname(hostname) {
  return hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
}

function isGoogleHostname(hostname) {
  const host = hostname.toLowerCase().replace(/\.$/, "");

  return (
    host === "google.com" ||
    host.endsWith(".google.com") ||
    host === "google.co.uk" ||
    host.endsWith(".google.co.uk") ||
    /^([a-z0-9-]+\.)*google\.(?:[a-z]{2,3}|co\.[a-z]{2}|com\.[a-z]{2})$/i.test(
      host
    )
  );
}

function normalizeExternalUrl(input) {
  let url;

  try {
    url = new URL(input);
  } catch {
    return null;
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password ||
    isGoogleHostname(url.hostname)
  ) {
    return null;
  }

  url.hostname = normalizeHostname(url.hostname);
  url.hash = "";
  url.pathname = url.pathname.replace(/\/+$/, "") || "/";
  url.searchParams.sort();

  return {
    url: url.href,
    domain: url.hostname,
  };
}

function resolveEmbeddedDestination(value, baseUrl, depth = 0) {
  let candidate = value.trim();

  for (let attempt = 0; attempt < 3 && candidate; attempt++) {
    let parsed;

    try {
      if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(candidate)) {
        parsed = new URL(candidate, baseUrl);
      } else if (
        /^(?:[a-z\d-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#][^\s]*)?$/i.test(
          candidate
        )
      ) {
        parsed = new URL(`https://${candidate}`);
      }
    } catch {
      parsed = null;
    }

    if (parsed) {
      if (!isGoogleHostname(parsed.hostname)) {
        return normalizeExternalUrl(parsed.href);
      }

      const path = parsed.pathname.replace(/\/+$/, "");
      if (depth < 2 && ["/url", "/goto"].includes(path)) {
        for (const parameter of [
          "q",
          "url",
          "adurl",
          "dest",
          "redirect",
          "continue",
        ]) {
          for (const nestedValue of parsed.searchParams.getAll(parameter)) {
            const destination = resolveEmbeddedDestination(
              nestedValue,
              parsed,
              depth + 1
            );
            if (destination) return destination;
          }
        }
      }
    }

    try {
      const decoded = decodeURIComponent(candidate);
      if (decoded === candidate) break;
      candidate = decoded.trim();
    } catch {
      break;
    }
  }

  return null;
}

/* ------------------------------------------------------------------ *
 * Domain helpers
 * ------------------------------------------------------------------ */

export function normalizeTargetDomain(input) {
  if (typeof input !== "string" || !input.trim()) {
    throw new Error("A target domain is required");
  }

  const value = input.trim();
  const urlInput = /^[a-z][a-z\d+.-]*:\/\//i.test(value)
    ? value
    : `https://${value}`;

  let url;

  try {
    url = new URL(urlInput);
  } catch {
    throw new Error("The target domain is invalid");
  }

  if (
    !["http:", "https:"].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password
  ) {
    throw new Error("The target domain is invalid");
  }

  return normalizeHostname(url.hostname);
}

export function isTargetDomain(resultDomain, targetDomain) {
  return (
    resultDomain === targetDomain ||
    resultDomain.endsWith(`.${targetDomain}`)
  );
}

export function isNonOrganicDomain(domain) {
  return (
    domain === "youtube.com" ||
    domain.endsWith(".youtube.com") ||
    domain === "youtu.be"
  );
}

/* ------------------------------------------------------------------ *
 * SERP extraction (runs inside the browser context)
 * ------------------------------------------------------------------ */

export function extractGoogleSerpPage(documentRef) {
  const doc = documentRef || document;
  const search = doc.querySelector("#search");

  if (!search) {
    return {
      searchFound: false,
      headingCount: 0,
      noResultsMessage: false,
      candidates: [],
    };
  }

  const headingCount = search.querySelectorAll("h3").length;
  const noResultsMessage =
    /\bdid not match any documents\b|\bno results found\b/i.test(
      search.textContent || ""
    );
  const featurePattern =
    /ai.?overview|shopping|video|top.?stories|people.?also.?ask|knowledge.?panel|featured.?snippet|local.?pack|sponsored|advertisement|carousel/i;
  const candidates = [];

  for (const titleContainer of search.querySelectorAll(".yuRUbf")) {
    const heading = titleContainer.querySelector("h3");
    const anchor = heading?.closest("a");
    const resultCard = titleContainer.closest(".MjjYud");

    if (
      !heading ||
      !anchor ||
      !resultCard ||
      !search.contains(resultCard)
    ) {
      continue;
    }

    if (
      resultCard.closest(
        "#tads, #tadsb, #bottomads, [data-text-ad], .uEierd"
      )
    ) {
      continue;
    }

    const siteNames = Array.from(
      resultCard.querySelectorAll(".VuuXrf"),
      (element) => element.textContent?.trim().replace(/\s+/g, " ") || ""
    );
    const siteName = siteNames[0] || "";
    const isYouTubeResult = siteNames.some((name) => /^youtube\b/i.test(name));

    if (isYouTubeResult) continue;

    let isFeature = false;
    let ancestor = resultCard;

    while (ancestor && ancestor !== search) {
      const metadata = [
        ancestor.id,
        typeof ancestor.className === "string"
          ? ancestor.className
          : ancestor.getAttribute("class"),
        ancestor.getAttribute("aria-label"),
        ancestor.getAttribute("data-attrid"),
        ancestor.getAttribute("data-featureid"),
        ancestor.getAttribute("role"),
      ]
        .filter(Boolean)
        .join(" ");

      if (featurePattern.test(metadata)) {
        isFeature = true;
        break;
      }

      ancestor = ancestor.parentElement;
    }

    if (isFeature) continue;

    const href = anchor.getAttribute("href") || anchor.href;
    const title = heading.textContent?.trim().replace(/\s+/g, " ");

    if (!href || !title) continue;

    const snippet =
      resultCard
        .querySelector(".VwiC3b")
        ?.textContent?.trim()
        .replace(/\s+/g, " ") || "";

    candidates.push({ href, title, snippet, siteName: siteName || "" });
  }

  return {
    searchFound: true,
    headingCount,
    noResultsMessage,
    candidates,
  };
}

/* ------------------------------------------------------------------ *
 * URL resolution: /url?q= via HTTP, /goto via throwaway tab
 * ------------------------------------------------------------------ */

export async function resolveGoogleResultUrl(rawHref, options = {}) {
  const { requestContext, context } = options || {};
  let currentUrl;

  try {
    currentUrl = new URL(rawHref, GOOGLE_SEARCH_URL);
  } catch {
    return null;
  }

  if (!isGoogleHostname(currentUrl.hostname)) {
    return normalizeExternalUrl(currentUrl.href);
  }

  if (!["/url", "/goto"].includes(currentUrl.pathname)) {
    return null;
  }

  for (const parameter of [
    "q",
    "url",
    "adurl",
    "dest",
    "redirect",
    "continue",
  ]) {
    for (const embedded of currentUrl.searchParams.getAll(parameter)) {
      const destination = resolveEmbeddedDestination(embedded, currentUrl);
      if (destination) return destination;
    }
  }

  if (requestContext) {
    let response;
    try {
      response = await requestContext.get(currentUrl.href, {
        maxRedirects: 10,
        timeout: 10_000,
        failOnStatusCode: false,
      });

      const responseUrl =
        typeof response.url === "function" ? response.url() : null;
      if (responseUrl) {
        const destination = normalizeExternalUrl(responseUrl);
        if (destination) return destination;
      }

      const location = response.headers()["location"];
      const status = response.status();

      if (location && status >= 300 && status < 400) {
        const next = new URL(location, currentUrl);
        if (!isGoogleHostname(next.hostname)) {
          const normalized = normalizeExternalUrl(next.href);
          if (normalized) return normalized;
        }
      }
    } catch {
      /* fall through */
    } finally {
      if (response && typeof response.dispose === "function") {
        await response.dispose().catch(() => {});
      }
    }
  }

  if (context) {
    return resolveViaBrowserTab(currentUrl.href, context);
  }

  return null;
}

async function resolveViaBrowserTab(googleUrl, context) {
  let tab;
  try {
    tab = await context.newPage();
    tab.setDefaultNavigationTimeout(10_000);

    await tab.goto(googleUrl, {
      waitUntil: "domcontentloaded",
      timeout: 10_000,
    });

    await tab.waitForURL((url) => !isGoogleHostname(url.hostname), {
      timeout: 6_000,
    });

    return normalizeExternalUrl(tab.url());
  } catch {
    return null;
  } finally {
    if (tab) {
      await tab.close().catch(() => {});
    }
  }
}

/* ------------------------------------------------------------------ *
 * Appending organic results (positions set by caller)
 * ------------------------------------------------------------------ */

export function appendOrganicResults(results, pageNumber, allResults, seenUrls) {
  for (const result of results) {
    if (seenUrls.has(result.url)) continue;
    seenUrls.add(result.url);
    allResults.push(result);
  }
}