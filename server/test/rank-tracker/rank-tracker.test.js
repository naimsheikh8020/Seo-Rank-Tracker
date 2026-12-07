import assert from "node:assert/strict";
import test from "node:test";
import { parseHTML } from "linkedom";

import {
  appendOrganicResults,
  extractGoogleSerpPage,
  isNonOrganicDomain,
  isTargetDomain,
  normalizeTargetDomain,
  resolveGoogleResultUrl,
} from "../../services/rank-tracker/serp-extraction.js";
import { rankTracker } from "../../services/rank-tracker/rankTracker.service.js";
import { keywordTracking } from "../../services/rank-tracker/keyword-tracking.service.js";

function parseFixture(html) {
  return parseHTML(html).document;
}

function organicCard(href, title, snippet = "") {
  return `
    <div class="MjjYud">
      <div class="yuRUbf">
        <a href="${href}"><h3>${title}</h3></a>
      </div>
      <div class="VwiC3b">${snippet}</div>
    </div>
  `;
}

function browserDependencies(pages, options = {}) {
  const calls = {
    navigations: [],
    redirectNavigations: [],
    redirects: [],
    browserClosed: false,
    sessionReleased: false,
  };

  let currentDocument;
  let currentPageUrl;

  const page = {
    setDefaultNavigationTimeout() {},
    setDefaultTimeout() {},
    async goto(url, navigationOptions = {}) {
      if (navigationOptions.waitUntil === "commit") {
        calls.redirectNavigations.push(url);
        currentPageUrl = options.browserRedirects?.get(url) || url;
        return;
      }

      calls.navigations.push(url);

      if (options.navigationError) {
        throw options.navigationError;
      }

      currentPageUrl = url;
      const start = Number(new URL(url).searchParams.get("start") || 0);
      const html = pages.get(start);

      if (!html) {
        throw new Error(`No fixture for search offset ${start}`);
      }

      currentDocument = parseFixture(html);
    },
    url() {
      return currentPageUrl || "about:blank";
    },
    async waitForURL(predicate) {
      if (!predicate(new URL(currentPageUrl))) {
        const error = new Error("Navigation timed out");
        error.name = "TimeoutError";
        throw error;
      }
    },
    locator(selector) {
      if (selector === "button#L2AGLb") {
        return {
          isVisible: async () => false,
          click: async () => {},
        };
      }

      if (selector === "#search") {
        return {
          waitFor: async () => {
            if (!currentDocument?.querySelector("#search")) {
              throw new Error("Search container missing in fixture");
            }
          },
        };
      }

      throw new Error(`Unexpected selector: ${selector}`);
    },
    async evaluate(extractor) {
      return extractor(currentDocument);
    },
  };

  const context = {
    pages: () => [],
    newPage: async () => page,
    request: {
      async get(url, requestOptions) {
        calls.redirects.push({ url, requestOptions });
        const location = options.redirects?.get(url);

        return {
          status: () => (location ? 302 : 200),
          headers: () => (location ? { location } : {}),
        };
      },
    },
  };

  const browser = {
    contexts: () => [context],
    async close() {
      calls.browserClosed = true;
    },
  };

  const browserbaseClient = {
    sessions: {
      async create() {
        return { id: "fixture-session", connectUrl: "fixture://browser" };
      },
      async update(sessionId, update) {
        assert.equal(sessionId, "fixture-session");
        assert.equal(update.status, "REQUEST_RELEASE");
        calls.sessionReleased = true;
      },
    },
  };

  return {
    calls,
    dependencies: {
      browserbaseClient,
      connectToBrowser: async () => browser,
    },
  };
}

test("extracts organic cards and ignores feature and ad headings", () => {
  const document = parseFixture(`
    <div id="search">
      <div id="rso">
        ${organicCard("/goto?url=CAES-first", "Organic one", "Snippet one")}
        <div class="video-carousel">
          <div class="MjjYud"><h3><a href="https://youtube.com/watch?v=1">Video feature</a></h3></div>
        </div>
        <div class="ai-overview">
          ${organicCard("https://example.net/ai-source", "AI source")}
        </div>
        <div id="bottomads">
          ${organicCard("https://ads.example.net/sponsored", "Sponsored result")}
        </div>
        ${organicCard(
          "/url?q=https%3A%2F%2Fwww.example.org%2Fpage",
          "Organic two",
          "Snippet two"
        )}
      </div>
    </div>
  `);

  const extracted = extractGoogleSerpPage(document);

  assert.equal(extracted.searchFound, true);
  assert.equal(extracted.headingCount, 5);
  assert.deepEqual(
    extracted.candidates.map(({ title, snippet }) => ({ title, snippet })),
    [
      { title: "Organic one", snippet: "Snippet one" },
      { title: "Organic two", snippet: "Snippet two" },
    ]
  );
});

test("excludes YouTube channel cards even when they use an organic result wrapper", () => {
  const document = parseFixture(`
    <div id="search">
      <div class="MjjYud">
        <div class="yuRUbf">
          <a href="/goto?url=CAES-youtube">
            <h3>JavaScript Tutorials</h3>
            <span class="VuuXrf">YouTube · Dani Krossing</span>
          </a>
        </div>
      </div>
      ${organicCard("https://example.com/tutorial", "Organic result")}
    </div>
  `);

  const extracted = extractGoogleSerpPage(document);

  assert.deepEqual(
    extracted.candidates.map(({ title }) => title),
    ["Organic result"]
  );
});

test("resolves /url destinations and opaque /goto tokens without guessing", async () => {
  const direct = await resolveGoogleResultUrl(
    "/url?q=https%3A%2F%2Fwww.Example.com%2Fguide%2F%23section",
    null
  );

  assert.deepEqual(direct, {
    url: "https://example.com/guide",
    domain: "example.com",
  });

  const redirectRequests = [];
  const resolved = await resolveGoogleResultUrl(
    "https://www.google.com/goto?url=CAESopaque-token",
    {
      requestContext: {
        async get(url, options) {
          redirectRequests.push({ url, options });
          return {
            status: () => 302,
            headers: () => ({
              location: "https://blog.example.com/article",
            }),
          };
        },
      },
    }
  );

  assert.deepEqual(resolved, {
    url: "https://blog.example.com/article",
    domain: "blog.example.com",
  });
  assert.equal(redirectRequests.length, 1);
  assert.equal(redirectRequests[0].options.maxRedirects, 10);

  const unresolved = await resolveGoogleResultUrl(
    "https://www.google.com/goto?url=CAESopaque-token",
    {
      requestContext: {
        async get() {
          return {
            status: () => 200,
            headers: () => ({}),
          };
        },
      },
    }
  );

  assert.equal(unresolved, null);
});

test("resolves encoded and nested Google result destinations", async () => {
  const encoded = await resolveGoogleResultUrl(
    "https://www.google.com/url?url=https%253A%252F%252Fwww.applegadgetsbd.com%252Fmobile",
    null
  );
  const nested = await resolveGoogleResultUrl(
    "https://www.google.com/url?url=https%3A%2F%2Fwww.google.com%2Furl%3Fq%3Dhttps%253A%252F%252Fapplegadgetsbd.com%252F",
    null
  );

  assert.deepEqual(encoded, {
    url: "https://applegadgetsbd.com/mobile",
    domain: "applegadgetsbd.com",
  });
  assert.deepEqual(nested, {
    url: "https://applegadgetsbd.com/",
    domain: "applegadgetsbd.com",
  });
});

test("resolves a Google redirect from the final HTTP response URL", async () => {
  let requestOptions;
  const destination = await resolveGoogleResultUrl(
    "https://www.google.com/goto?url=opaque-token",
    {
      requestContext: {
        async get(_url, options) {
          requestOptions = options;
          return {
            url: () => "https://www.applegadgetsbd.com/phones",
            status: () => 200,
            headers: () => ({}),
            async dispose() {},
          };
        },
      },
    }
  );

  assert.deepEqual(destination, {
    url: "https://applegadgetsbd.com/phones",
    domain: "applegadgetsbd.com",
  });
  assert.equal(requestOptions.maxRedirects, 10);
});

test("normalizes target domains and matches only exact domains or subdomains", () => {
  assert.equal(
    normalizeTargetDomain("HTTPS://WWW.Example.com/products"),
    "example.com"
  );
  assert.equal(isTargetDomain("shop.example.com", "example.com"), true);
  assert.equal(isTargetDomain("notexample.com", "example.com"), false);
  assert.equal(isNonOrganicDomain("m.youtube.com"), true);
  assert.equal(isNonOrganicDomain("youtu.be"), true);
  assert.equal(isNonOrganicDomain("example.com"), false);
});

test("deduplicates canonical URLs and assigns sequential organic positions", async () => {
  const first = await resolveGoogleResultUrl(
    "https://www.example.org/page/",
    null
  );
  const duplicate = await resolveGoogleResultUrl(
    "https://example.org/page",
    null
  );
  const second = await resolveGoogleResultUrl(
    "https://docs.example.net/guide?b=2&a=1",
    null
  );
  const third = await resolveGoogleResultUrl(
    "https://example.edu/resource",
    null
  );

  const allResults = [];
  const seenUrls = new Set();
  appendOrganicResults([first, second], 1, allResults, seenUrls);
  appendOrganicResults([duplicate, third], 2, allResults, seenUrls);

  assert.deepEqual(
    allResults.map(({ url, position, page }) => ({ url, position, page })),
    [
      { url: "https://example.org/page", position: 1, page: 1 },
      {
        url: "https://docs.example.net/guide?a=1&b=2",
        position: 2,
        page: 1,
      },
      { url: "https://example.edu/resource", position: 3, page: 2 },
    ]
  );
});

test("resolves target position from organic results and stops after the match", async () => {
  const firstHref = "https://www.google.com/goto?url=CAES-first";
  const pages = new Map([
    [
      0,
      `<div id="search">${organicCard(
        firstHref,
        "Other site"
      )}${organicCard(
        "/url?q=https%3A%2F%2Fblog.example.com%2Fguide",
        "Target subdomain"
      )}${organicCard(
        "/goto?url=CAES-unresolved-after-target",
        "Result after target"
      )}<div class="video-carousel"><h3>Not an organic result</h3></div></div>`,
    ],
  ]);
  const { calls, dependencies } = browserDependencies(pages, {
    redirects: new Map([
      [firstHref, "https://other.example.net/first"],
    ]),
  });

  const result = await rankTracker(
    "seo keyword",
    "example.com",
    dependencies
  );

  assert.equal(result.success, true);
  assert.equal(result.data.position, 2);
  assert.equal(result.data.page, 1);
  assert.equal(result.data.totalResultsScanned, 2);
  assert.equal(result.data.competitors[0].position, 1);
  assert.equal(calls.navigations.length, 1);
  assert.equal(calls.browserClosed, true);
  assert.equal(calls.sessionReleased, true);
});

test("uses browser navigation to verify an opaque Google redirect", async () => {
  const redirectHref = "https://www.google.com/goto?url=CAES-browser";
  const pages = new Map([
    [
      0,
      `<div id="search">${organicCard(redirectHref, "Target result")}</div>`,
    ],
  ]);
  const { calls, dependencies } = browserDependencies(pages, {
    browserRedirects: new Map([
      [redirectHref, "https://www.example.com/tutorial"],
    ]),
  });

  const result = await rankTracker(
    "seo keyword",
    "example.com",
    dependencies
  );

  assert.equal(result.data.position, 1);
  assert.equal(result.data.totalResultsScanned, 1);
  assert.deepEqual(calls.redirectNavigations, [redirectHref]);
  assert.equal(calls.browserClosed, true);
  assert.equal(calls.sessionReleased, true);
});

test("does not count resolved YouTube links toward the organic position", async () => {
  const youtubeHref = "https://www.google.com/goto?url=CAES-youtube";
  const pages = new Map([
    [
      0,
      `<div id="search">${organicCard(
        youtubeHref,
        "Video result"
      )}${organicCard(
        "https://example.com/tutorial",
        "Target result"
      )}</div>`,
    ],
  ]);
  const { calls, dependencies } = browserDependencies(pages, {
    browserRedirects: new Map([
      [youtubeHref, "https://www.youtube.com/watch?v=abc"],
    ]),
  });

  const result = await rankTracker(
    "seo keyword",
    "example.com",
    dependencies
  );

  assert.equal(result.data.position, 1);
  assert.equal(result.data.totalResultsScanned, 1);
  assert.deepEqual(calls.redirectNavigations, [youtubeHref]);
});

test("returns a successful not-found result after scanning at most three pages", async () => {
  const pages = new Map([
    [
      0,
      `<div id="search">${organicCard(
        "https://www.example.org/page/",
        "First"
      )}${organicCard("https://docs.example.net/guide", "Second")}</div>`,
    ],
    [
      10,
      `<div id="search">${organicCard(
        "https://example.org/page",
        "Duplicate"
      )}${organicCard("https://shop.example.io/item", "Third")}</div>`,
    ],
    [
      20,
      `<div id="search">${organicCard(
        "https://example.edu/resource",
        "Fourth"
      )}</div>`,
    ],
  ]);
  const { calls, dependencies } = browserDependencies(pages);

  const result = await rankTracker(
    "seo keyword",
    "missing.example",
    dependencies
  );

  assert.equal(result.success, true);
  assert.equal(result.data.position, null);
  assert.equal(result.data.page, null);
  assert.equal(result.data.totalResultsScanned, 4);
  assert.deepEqual(
    calls.navigations.map((url) => new URL(url).searchParams.get("start")),
    ["0", "10", "20"]
  );
  assert.equal(calls.browserClosed, true);
  assert.equal(calls.sessionReleased, true);
});

test("closes the browser and releases Browserbase after navigation errors", async () => {
  const { calls, dependencies } = browserDependencies(
    new Map(),
    { navigationError: new Error("fixture navigation failure") }
  );

  await assert.rejects(
    rankTracker("seo keyword", "example.com", dependencies),
    /fixture navigation failure/
  );
  assert.equal(calls.browserClosed, true);
  assert.equal(calls.sessionReleased, true);
});

test("marks a successful not-found check completed with null position", async () => {
  const tracking = {
    keyword: "seo keyword",
    domain: "example.com",
    currentPosition: 5,
    currentPage: 1,
    bestPosition: 3,
    positionChange: 1,
    status: "checking",
    rankHistory: [],
    saveCalls: 0,
    async save() {
      this.saveCalls += 1;
    },
  };

  const result = await keywordTracking(tracking, async () => ({
    success: true,
    data: {
      keyword: "seo keyword",
      targetDomain: "example.com",
      position: null,
      page: null,
      title: "",
      snippet: "",
      competitors: [],
      totalResultsScanned: 4,
    },
  }));

  assert.equal(result.success, true);
  assert.equal(tracking.status, "completed");
  assert.equal(tracking.currentPosition, null);
  assert.equal(tracking.currentPage, null);
  assert.equal(tracking.positionChange, null);
  assert.equal(tracking.bestPosition, 3);
  assert.equal(tracking.rankHistory.at(-1).position, null);
  assert.equal(tracking.saveCalls, 1);
});

test("persists failed state and propagates ranking errors without a retry", async () => {
  const tracking = {
    keyword: "seo keyword",
    domain: "example.com",
    status: "checking",
    rankHistory: [],
    saveCalls: 0,
    async save() {
      this.saveCalls += 1;
    },
  };
  const failure = new Error("SERP extraction failed");
  let attempts = 0;

  await assert.rejects(
    keywordTracking(tracking, async () => {
      attempts += 1;
      throw failure;
    }),
    (error) => error === failure
  );

  assert.equal(attempts, 1);
  assert.equal(tracking.status, "failed");
  assert.equal(tracking.saveCalls, 1);
});

