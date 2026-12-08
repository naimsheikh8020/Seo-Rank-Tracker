import assert from "node:assert/strict";
import { test } from "node:test";

if (!process.env.BROWSERBASE_API_KEY) {
  process.env.BROWSERBASE_API_KEY = "test-api-key";
}

const { aggregateCrawledPages, assertPublicUrl, normalizeCrawlUrl } = await import(
  "../../services/analysis/scraperService.js"
);

test("normalizeCrawlUrl accepts same-site HTML URLs and strips fragments", () => {
  const allowedHosts = new Set(["example.com", "www.example.com"]);

  assert.equal(
    normalizeCrawlUrl("/products?id=1#details", "https://example.com/", allowedHosts),
    "https://example.com/products?id=1"
  );
  assert.equal(
    normalizeCrawlUrl("https://www.example.com/about", "https://example.com/", allowedHosts),
    "https://www.example.com/about"
  );
});

test("normalizeCrawlUrl rejects off-site and non-page URLs", () => {
  const allowedHosts = new Set(["example.com", "www.example.com"]);

  assert.equal(normalizeCrawlUrl("https://other.example/page", "https://example.com/", allowedHosts), null);
  assert.equal(normalizeCrawlUrl("mailto:hello@example.com", "https://example.com/", allowedHosts), null);
  assert.equal(normalizeCrawlUrl("/assets/logo.png", "https://example.com/", allowedHosts), null);
});

test("assertPublicUrl accepts public IPv4 and blocks private addresses", async () => {
  await assert.doesNotReject(assertPublicUrl("https://104.26.10.251/"));
  await assert.rejects(assertPublicUrl("http://127.0.0.1/"), /not publicly accessible/);
  await assert.rejects(assertPublicUrl("http://169.254.169.254/"), /not publicly accessible/);
  await assert.rejects(assertPublicUrl("http://[::1]/"), /not publicly accessible/);
  await assert.rejects(
    assertPublicUrl("http://[::ffff:127.0.0.1]/"),
    /not publicly accessible/
  );
});

test("aggregateCrawledPages summarizes successes and preserves failed page records", () => {
  const page = (overrides = {}) => ({
    url: "https://example.com/",
    success: true,
    statusCode: 200,
    metaData: { title: "Home" },
    headings: { h1: 1, h2: 2, h3: 0, h4: 0, h5: 0, h6: 0, h1Texts: ["Home"] },
    links: { internal: 3, external: 1, broken: null, total: 4 },
    images: { total: 2, missingAlt: 1, withAlt: 1 },
    loadTime: 1000,
    pageSize: 2000,
    wordCount: 100,
    bodyText: "home page text",
    internalUrls: [],
    ...overrides,
  });

  const result = aggregateCrawledPages(
    [
      page(),
      page({
        url: "https://example.com/about",
        metaData: { title: "About" },
        headings: { h1: 1, h2: 1, h3: 0, h4: 0, h5: 0, h6: 0, h1Texts: ["About"] },
        loadTime: 2000,
        pageSize: 4000,
        wordCount: 200,
      }),
      page({ url: "https://example.com/private", success: false }),
    ],
    "https://example.com/"
  );

  assert.equal(result.pageCount, 3);
  assert.equal(result.successfulPageCount, 2);
  assert.equal(result.failedPageCount, 1);
  assert.equal(result.headings.h1, 2);
  assert.equal(result.links.total, 8);
  assert.equal(result.images.missingAlt, 2);
  assert.equal(result.loadTime, 1500);
  assert.equal(result.pageSize, 3000);
  assert.equal(result.wordCount, 300);
  assert.equal(result.links.broken, null);
});
