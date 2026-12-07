
// import { chromium } from "playwright";
// import Browserbase from "browserbase";

// const bb = new Browserbase({
//   apiKey: process.env.BROWSERBASE_API_KEY,
// });

// export async function scrapeUrl(url) {
//   let browser;

//   try {
//     const session = await bb.session.create({
//       browserSettings: {
//         blockAds: true,
//       },
//     });

//     browser = await chromium.connectOverCDP(session.wsEndpoint);

//     const context = browser.contexts()[0];

//     if (!context) {
//       throw new Error("Browser context not found");
//     }

//     const page = await context.newPage();

//     page.setDefaultNavigationTimeout(15000);

//     const startTime = Date.now();

//     let response;

//     try {
//       response = await page.goto(url, {
//         waitUntil: "domcontentloaded",
//         timeout: 15000,
//       });
//     } catch (navError) {
//       throw new Error(`Website navigation failed: ${navError.message}`);
//     }

//     const loadTime = Date.now() - startTime;

//     // Allow dynamically rendered content to settle
//     await page.waitForTimeout(1500);

//     // Extract SEO data
//     const scrapedData = await page.evaluate(() => {
//       const getMeta = (name) => {
//         const element =
//           document.querySelector(`meta[name="${name}"]`) ||
//           document.querySelector(`meta[property="${name}"]`);

//         return element?.getAttribute("content") || "";
//       };

//       // Metadata
//       const title = document.title || "";
//       const description = getMeta("description");

//       const canonical =
//         document.querySelector('link[rel="canonical"]')?.href || "";

//       const robots = getMeta("robots");
//       const ogTitle = getMeta("og:title");
//       const ogDescription = getMeta("og:description");
//       const ogImage = getMeta("og:image");
//       const twitterCard = getMeta("twitter:card");
//       const viewport = getMeta("viewport");

//       const charsetElement = document.querySelector("meta[charset]");

//       const charset =
//         charsetElement?.getAttribute("charset") || "";

//       const metaData = {
//         title,
//         description,
//         canonical,
//         robots,
//         ogTitle,
//         ogDescription,
//         ogImage,
//         twitterCard,
//         viewport,
//         charset,
//       };

//       // Headings
//       const h1Elements = document.querySelectorAll("h1");

//       const h1Texts = Array.from(h1Elements).map(
//         (element) => element.textContent?.trim() || ""
//       );

//       const headings = {
//         h1: document.querySelectorAll("h1").length,
//         h2: document.querySelectorAll("h2").length,
//         h3: document.querySelectorAll("h3").length,
//         h4: document.querySelectorAll("h4").length,
//         h5: document.querySelectorAll("h5").length,
//         h6: document.querySelectorAll("h6").length,
//         h1Texts,
//       };

//       // Links
//       const allLinks = Array.from(
//         document.querySelectorAll("a[href]")
//       ).map((element) => element.href);

//       const currentHost = window.location.hostname;

//       let internalLinks = 0;
//       let externalLinks = 0;

//       allLinks.forEach((href) => {
//         try {
//           const linkUrl = new URL(href);

//           if (["mailto:", "tel:", "javascript:"].includes(linkUrl.protocol)) {
//             return;
//           }

//           if (linkUrl.hostname === currentHost) {
//             internalLinks++;
//           } else {
//             externalLinks++;
//           }
//         } catch {
//           // Ignore invalid links
//         }
//       });

//       const links = {
//         internal: internalLinks,
//         external: externalLinks,
//         total: internalLinks + externalLinks,
//       };

//       // Images
//       const allImages = Array.from(
//         document.querySelectorAll("img")
//       );

//       const missingAlt = allImages.filter(
//         (image) => !image.alt || !image.alt.trim()
//       ).length;

//       const images = {
//         total: allImages.length,
//         missingAlt,
//         withAlt: allImages.length - missingAlt,
//       };

//       // Page content
//       const bodyText = document.body?.innerText || "";

//       const wordCount = bodyText
//         .split(/\s+/)
//         .filter((word) => word.length > 0).length;

//       // Approximate HTML size, not actual transferred response size
//       const pageSize = new Blob([
//         document.documentElement.outerHTML,
//       ]).size;

//       return {
//         metaData,
//         headings,
//         links,
//         images,
//         bodyText: bodyText.substring(0, 3000),
//         wordCount,
//         pageSize,
//       };
//     });

//     return {
//       success: true,
//       data: {
//         ...scrapedData,
//         loadTime,
//         statusCode: response?.status() ?? 0,
//         url: page.url(),
//       },
//     };
//   } catch (error) {
//     console.error("[SCRAPER] Playwright session failed:", error.message);

//     return {
//       success: false,
//       message: error.message || "Website scraping failed",
//     };
//   } finally {
//     if (browser) {
//       try {
//         await browser.close();
//       } catch (error) {
//         console.error(
//           "[SCRAPER] Browser close failed:",
//           error.message
//         );
//       }
//     }
//   }
// }


import { chromium } from "playwright";
import Browserbase from "@browserbasehq/sdk";

const browserbase = new Browserbase({
  apiKey: process.env.BROWSERBASE_API_KEY,
});

export const scrapeUrl = async (url) => {
  let browser;

  try {
    if (!process.env.BROWSERBASE_API_KEY) {
      throw new Error("BROWSERBASE_API_KEY is not configured");
    }

    // 1. Create a Browserbase session
    const session = await browserbase.sessions.create({
      browserSettings: {
        blockAds: true,
      },
    });

    console.log(`[SCRAPER] Browserbase session created: ${session.id}`);

    // 2. Connect Playwright to the remote browser
    browser = await chromium.connectOverCDP(session.connectUrl);

    // 3. Get the default browser context
    const context = browser.contexts()[0];

    if (!context) {
      throw new Error("Browser context not found");
    }

    // Browserbase normally provides an initial page
    const page = context.pages()[0] || await context.newPage();

    page.setDefaultNavigationTimeout(30000);

    // 4. Navigate to the website
    const startTime = Date.now();

    const response = await page.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    const loadTime = Date.now() - startTime;

    if (!response) {
      throw new Error("Website navigation returned no response");
    }

    if (response.status() >= 400) {
      throw new Error(`Website returned HTTP ${response.status()}`);
    }

    // Allow dynamically rendered content to settle
    await page.waitForTimeout(1500);

    // 5. Extract SEO information
    const scrapedData = await page.evaluate(() => {
      const getMeta = (name) => {
        const element =
          document.querySelector(`meta[name="${name}"]`) ||
          document.querySelector(`meta[property="${name}"]`);

        return element?.getAttribute("content") || "";
      };

      // Metadata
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

      // Headings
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

      // Links
      const allLinks = Array.from(
        document.querySelectorAll("a[href]")
      ).map((element) => element.href);

      const currentHost = window.location.hostname;

      let internalLinks = 0;
      let externalLinks = 0;

      allLinks.forEach((href) => {
        try {
          const linkUrl = new URL(href);

          if (!["http:", "https:"].includes(linkUrl.protocol)) {
            return;
          }

          if (linkUrl.hostname === currentHost) {
            internalLinks++;
          } else {
            externalLinks++;
          }
        } catch {
          // Ignore invalid links
        }
      });

      const links = {
        internal: internalLinks,
        external: externalLinks,
        broken: 0,
        total: internalLinks + externalLinks,
      };

      // Images
      const allImages = Array.from(
        document.querySelectorAll("img")
      );

      const missingAlt = allImages.filter(
        (image) => !image.alt || !image.alt.trim()
      ).length;

      const images = {
        total: allImages.length,
        missingAlt,
        withAlt: allImages.length - missingAlt,
      };

      // Page content
      const bodyText = document.body?.innerText || "";

      const wordCount = bodyText
        .split(/\s+/)
        .filter(Boolean).length;

      // Approximate rendered HTML size in bytes
      const pageSize = new Blob([
        document.documentElement.outerHTML,
      ]).size;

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

    // 6. Return scraped data
    return {
      success: true,
      data: {
        ...scrapedData,
        loadTime,
        statusCode: response.status(),
        url: page.url(),
      },
    };
  } catch (error) {
    console.error("[SCRAPER] Error:", error.stack || error.message);

    return {
      success: false,
      message: error.message || "Website scraping failed",
    };
  } finally {
    // 7. Close the remote browser session
    if (browser) {
      try {
        await browser.close();
        console.log("[SCRAPER] Browser session closed");
      } catch (error) {
        console.error(
          "[SCRAPER] Browser close failed:",
          error.message
        );
      }
    }
  }
};
