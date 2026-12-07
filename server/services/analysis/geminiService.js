
// import { GoogleGenAI, Type } from "@google/genai";

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY,
// });

// const seoAnalysisSchema = {
//   type: Type.OBJECT,
//   properties: {
//     overallScore: { type: Type.INTEGER },
//     categories: {
//       type: Type.OBJECT,
//       properties: {
//         seo: { type: Type.INTEGER },
//         performance: { type: Type.INTEGER },
//         accessibility: { type: Type.INTEGER },
//         bestPractices: { type: Type.INTEGER },
//       },
//       required: [
//         "seo",
//         "performance",
//         "accessibility",
//         "bestPractices",
//       ],
//     },
//     keywords: {
//       type: Type.ARRAY,
//       items: {
//         type: Type.OBJECT,
//         properties: {
//           word: { type: Type.STRING },
//           count: { type: Type.INTEGER },
//           density: { type: Type.NUMBER },
//         },
//         required: ["word", "count", "density"],
//       },
//     },
//     issues: {
//       type: Type.ARRAY,
//       items: {
//         type: Type.OBJECT,
//         properties: {
//           severity: {
//             type: Type.STRING,
//             enum: ["critical", "warning", "info"],
//           },
//           category: { type: Type.STRING },
//           message: { type: Type.STRING },
//           recommendation: { type: Type.STRING },
//         },
//         required: [
//           "severity",
//           "category",
//           "message",
//           "recommendation",
//         ],
//       },
//     },
//   },
//   required: ["overallScore", "categories", "keywords", "issues"],
// };

// export async function analyzeSeoData(scrapedData) {
//   try {
//     const metaData = scrapedData.metaData || {};
//     const headings = scrapedData.headings || {};
//     const links = scrapedData.links || {};
//     const images = scrapedData.images || {};

//     const prompt = `
// You are an expert SEO analyst. Analyze the following website data and provide a comprehensive SEO audit.

// Website URL: ${scrapedData.url || ""}
// Load Time: ${scrapedData.loadTime ?? 0}ms
// Status Code: ${scrapedData.statusCode ?? 0}
// Page Size: ${Math.round((scrapedData.pageSize ?? 0) / 1024)}KB
// Word Count: ${scrapedData.wordCount ?? 0}

// META DATA:
// - Title: "${metaData.title || ""}" (${(metaData.title || "").length} chars)
// - Description: "${metaData.description || ""}" (${(metaData.description || "").length} chars)
// - Canonical: "${metaData.canonical || ""}"
// - Robots: "${metaData.robots || ""}"
// - OG Title: "${metaData.ogTitle || ""}"
// - OG Description: "${metaData.ogDescription || ""}"
// - OG Image: "${metaData.ogImage || ""}"
// - Twitter Card: "${metaData.twitterCard || ""}"
// - Viewport: "${metaData.viewport || ""}"
// - Charset: "${metaData.charset || ""}"

// HEADINGS:
// - H1: ${headings.h1 ?? 0} (texts: ${JSON.stringify(headings.h1Texts || [])})
// - H2: ${headings.h2 ?? 0}
// - H3: ${headings.h3 ?? 0}
// - H4: ${headings.h4 ?? 0}
// - H5: ${headings.h5 ?? 0}
// - H6: ${headings.h6 ?? 0}

// LINKS:
// - Internal: ${links.internal ?? 0}
// - External: ${links.external ?? 0}
// - Total: ${links.total ?? 0}

// IMAGES:
// - Total: ${images.total ?? 0}
// - Missing Alt Text: ${images.missingAlt ?? 0}
// - With Alt Text: ${images.withAlt ?? 0}

// PAGE CONTENT (first 3000 chars):
// ${scrapedData.bodyText || ""}

// Scoring guidelines:
// - Title: 50-60 chars optimal, must exist
// - Description: 150-160 chars optimal, must exist
// - H1: exactly 1 is ideal
// - Images: all should have alt text
// - Load time: <3s good, <5s ok, >5s poor
// - Page size: <3MB good
// - Must have viewport meta, charset, canonical
// - OG tags and Twitter cards are important
// - Internal linking is good for SEO
// - Word count: >300 words for content pages
// - Check heading hierarchy

// Severity levels must be exactly one of: "critical", "warning", or "info".
// Provide 5-15 issues sorted by severity (critical first).
// Be specific and actionable with recommendations.
// Extract top 10 keywords by frequency from the page content.
// `;

//     const response = await ai.models.generateContent({
//       model: "gemma-4-31b-it",
//       contents: [
//         {
//           role: "user",
//           parts: [{ text: prompt }],
//         },
//       ],
//       config: {
//         responseMimeType: "application/json",
//         responseSchema: seoAnalysisSchema,
//       },
//     });

//     const analysis = JSON.parse(response.text);

//     return {
//       success: true,
//       data: analysis,
//     };
//   } catch (error) {
//     console.error("[GEMINI] Analysis error:", error.message);

//     return {
//       success: false,
//       message: "Error occurred while analyzing SEO data",
//     };
//   }
// }

// import { GoogleGenAI, Type } from "@google/genai";

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY,
// });

// const seoAnalysisSchema = {
//   type: Type.OBJECT,
//   properties: {
//     overallScore: {
//       type: Type.INTEGER,
//     },
//     categories: {
//       type: Type.OBJECT,
//       properties: {
//         seo: { type: Type.INTEGER },
//         performance: { type: Type.INTEGER },
//         accessibility: { type: Type.INTEGER },
//         bestPractices: { type: Type.INTEGER },
//       },
//       required: [
//         "seo",
//         "performance",
//         "accessibility",
//         "bestPractices",
//       ],
//     },
//     keywords: {
//       type: Type.ARRAY,
//       items: {
//         type: Type.OBJECT,
//         properties: {
//           word: { type: Type.STRING },
//           count: { type: Type.INTEGER },
//           density: { type: Type.NUMBER },
//         },
//         required: ["word", "count", "density"],
//       },
//     },
//     issues: {
//       type: Type.ARRAY,
//       items: {
//         type: Type.OBJECT,
//         properties: {
//           severity: {
//             type: Type.STRING,
//             enum: ["critical", "warning", "info"],
//           },
//           category: { type: Type.STRING },
//           message: { type: Type.STRING },
//           recommendation: { type: Type.STRING },
//         },
//         required: [
//           "severity",
//           "category",
//           "message",
//           "recommendation",
//         ],
//       },
//     },
//   },
//   required: ["overallScore", "categories", "keywords", "issues"],
// };

// export async function analyzeSeoData(scrapedData) {
//   try {
//     const metaData = scrapedData.metaData || {};
//     const headings = scrapedData.headings || {};
//     const links = scrapedData.links || {};
//     const images = scrapedData.images || {};

//     const prompt = `
// You are an expert SEO analyst. Analyze the following website data.

// Website URL: ${scrapedData.url || ""}
// Load Time: ${scrapedData.loadTime ?? 0}ms
// Status Code: ${scrapedData.statusCode ?? 0}
// Page Size: ${Math.round((scrapedData.pageSize ?? 0) / 1024)}KB
// Word Count: ${scrapedData.wordCount ?? 0}

// META DATA:
// - Title: "${metaData.title || ""}" (${(metaData.title || "").length} chars)
// - Description: "${metaData.description || ""}" (${(metaData.description || "").length} chars)
// - Canonical: "${metaData.canonical || ""}"
// - Robots: "${metaData.robots || ""}"
// - OG Title: "${metaData.ogTitle || ""}"
// - OG Description: "${metaData.ogDescription || ""}"
// - OG Image: "${metaData.ogImage || ""}"
// - Twitter Card: "${metaData.twitterCard || ""}"
// - Viewport: "${metaData.viewport || ""}"
// - Charset: "${metaData.charset || ""}"

// HEADINGS:
// - H1: ${headings.h1 ?? 0}
// - H1 texts: ${JSON.stringify(headings.h1Texts || [])}
// - H2: ${headings.h2 ?? 0}
// - H3: ${headings.h3 ?? 0}
// - H4: ${headings.h4 ?? 0}
// - H5: ${headings.h5 ?? 0}
// - H6: ${headings.h6 ?? 0}

// LINKS:
// - Internal: ${links.internal ?? 0}
// - External: ${links.external ?? 0}
// - Broken: ${links.broken ?? 0}
// - Total: ${links.total ?? 0}

// IMAGES:
// - Total: ${images.total ?? 0}
// - Missing Alt Text: ${images.missingAlt ?? 0}
// - With Alt Text: ${images.withAlt ?? 0}

// PAGE CONTENT:
// ${scrapedData.bodyText || ""}

// Scoring guidelines:
// - Title: 50-60 characters optimal.
// - Description: 150-160 characters optimal.
// - Exactly one H1 is ideal.
// - Images should have alt text.
// - Load time under 3 seconds is good; over 5 seconds is poor.
// - Page size under 3MB is good.
// - Check viewport, charset, canonical, OG tags and Twitter cards.
// - Internal linking is important.
// - Check heading hierarchy.
// - Consider word count in context of the page type.

// Return an overall score and category scores from 0 to 100.
// Provide 5-15 specific, actionable issues sorted by severity.
// Severity must be "critical", "warning", or "info".
// Extract the top 10 keywords by frequency from the page content.
// `;

//     const response = await ai.models.generateContent({
//       model: "gemini-3.5-flash-lite",
//       contents: [
//         {
//           role: "user",
//           parts: [{ text: prompt }],
//         },
//       ],
//       config: {
//         responseMimeType: "application/json",
//         responseSchema: seoAnalysisSchema,
//       },
//     });

//     const analysis = JSON.parse(response.text);

//     return {
//       success: true,
//       data: analysis,
//     };
//   } catch (error) {
//     console.error("[GEMINI] Analysis error:", error.message);

//     return {
//       success: false,
//       message: "Error occurred while analyzing SEO data",
//     };
//   }
// }
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

/* -------------------------------------------------- */
/* Retry helper with exponential backoff              */
/* -------------------------------------------------- */
async function withRetry(fn, { retries = 4, baseDelayMs = 1500 } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;

      const code =
        err?.status ??
        err?.code ??
        err?.error?.code ??
        err?.response?.status;

      const retryable = code === 503 || code === 429 || code === 500;
      if (!retryable || attempt === retries) throw err;

      const delay = baseDelayMs * 2 ** attempt; // 1.5s, 3s, 6s, 12s
      console.warn(
        `[GEMINI] ${code} (${err?.error?.status ?? err?.message ?? "error"}) — retry ${attempt + 1}/${retries} in ${delay}ms`
      );
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

/* -------------------------------------------------- */
/* Schema                                             */
/* -------------------------------------------------- */
const seoAnalysisSchema = {
  type: Type.OBJECT,
  properties: {
    overallScore: {
      type: Type.INTEGER,
    },
    categories: {
      type: Type.OBJECT,
      properties: {
        seo: { type: Type.INTEGER },
        performance: { type: Type.INTEGER },
        accessibility: { type: Type.INTEGER },
        bestPractices: { type: Type.INTEGER },
      },
      required: ["seo", "performance", "accessibility", "bestPractices"],
    },
    keywords: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          word: { type: Type.STRING },
          count: { type: Type.INTEGER },
          density: { type: Type.NUMBER },
        },
        required: ["word", "count", "density"],
      },
    },
    issues: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          severity: {
            type: Type.STRING,
            enum: ["critical", "warning", "info"],
          },
          category: { type: Type.STRING },
          message: { type: Type.STRING },
          recommendation: { type: Type.STRING },
        },
        required: ["severity", "category", "message", "recommendation"],
      },
    },
  },
  required: ["overallScore", "categories", "keywords", "issues"],
};

/* -------------------------------------------------- */
/* Prompt builder                                     */
/* -------------------------------------------------- */
function buildPrompt(scrapedData) {
  const metaData = scrapedData.metaData || {};
  const headings = scrapedData.headings || {};
  const links = scrapedData.links || {};
  const images = scrapedData.images || {};

  return `
You are an expert SEO analyst. Analyze the following website data.

Website URL: ${scrapedData.url || ""}
Load Time: ${scrapedData.loadTime ?? 0}ms
Status Code: ${scrapedData.statusCode ?? 0}
Page Size: ${Math.round((scrapedData.pageSize ?? 0) / 1024)}KB
Word Count: ${scrapedData.wordCount ?? 0}

META DATA:
- Title: "${metaData.title || ""}" (${(metaData.title || "").length} chars)
- Description: "${metaData.description || ""}" (${(metaData.description || "").length} chars)
- Canonical: "${metaData.canonical || ""}"
- Robots: "${metaData.robots || ""}"
- OG Title: "${metaData.ogTitle || ""}"
- OG Description: "${metaData.ogDescription || ""}"
- OG Image: "${metaData.ogImage || ""}"
- Twitter Card: "${metaData.twitterCard || ""}"
- Viewport: "${metaData.viewport || ""}"
- Charset: "${metaData.charset || ""}"

HEADINGS:
- H1: ${headings.h1 ?? 0}
- H1 texts: ${JSON.stringify(headings.h1Texts || [])}
- H2: ${headings.h2 ?? 0}
- H3: ${headings.h3 ?? 0}
- H4: ${headings.h4 ?? 0}
- H5: ${headings.h5 ?? 0}
- H6: ${headings.h6 ?? 0}

LINKS:
- Internal: ${links.internal ?? 0}
- External: ${links.external ?? 0}
- Broken: ${links.broken ?? 0}
- Total: ${links.total ?? 0}

IMAGES:
- Total: ${images.total ?? 0}
- Missing Alt Text: ${images.missingAlt ?? 0}
- With Alt Text: ${images.withAlt ?? 0}

PAGE CONTENT:
${scrapedData.bodyText || ""}

Scoring guidelines:
- Title: 50-60 characters optimal.
- Description: 150-160 characters optimal.
- Exactly one H1 is ideal.
- Images should have alt text.
- Load time under 3 seconds is good; over 5 seconds is poor.
- Page size under 3MB is good.
- Check viewport, charset, canonical, OG tags and Twitter cards.
- Internal linking is important.
- Check heading hierarchy.
- Consider word count in context of the page type.

Return an overall score and category scores from 0 to 100.
Provide 5-15 specific, actionable issues sorted by severity.
Severity must be "critical", "warning", or "info".
Extract the top 10 keywords by frequency from the page content.
`;
}

/* -------------------------------------------------- */
/* Gemini call with retry + fallback models           */
/* -------------------------------------------------- */
async function generateAnalysis(prompt) {
  // Fallback order: try the lite model first, then a slightly heavier one.
  const MODELS = ["gemini-3.5-flash-lite", "gemini-2.5-flash-lite"];
  let lastErr;

  for (const model of MODELS) {
    try {
      return await withRetry(
        () =>
          ai.models.generateContent({
            model,
            contents: [
              {
                role: "user",
                parts: [{ text: prompt }],
              },
            ],
            config: {
              responseMimeType: "application/json",
              responseSchema: seoAnalysisSchema,
            },
          }),
        { retries: 3, baseDelayMs: 1500 }
      );
    } catch (err) {
      lastErr = err;
      const code =
        err?.status ??
        err?.code ??
        err?.error?.code ??
        err?.response?.status;
      console.warn(`[GEMINI] ${model} failed (${code ?? "error"}), trying next model`);
    }
  }

  throw lastErr;
}

/* -------------------------------------------------- */
/* Public API                                         */
/* -------------------------------------------------- */
export async function analyzeSeoData(scrapedData) {
  try {
    const prompt = buildPrompt(scrapedData);

    const response = await generateAnalysis(prompt);

    if (!response?.text) {
      throw new Error("Gemini returned an empty response");
    }

    const analysis = JSON.parse(response.text);

    return {
      success: true,
      data: analysis,
    };
  } catch (error) {
    const code =
      error?.status ??
      error?.code ??
      error?.error?.code ??
      error?.response?.status;

    let message = "Error occurred while analyzing SEO data.";
    if (code === 503) {
      message = "AI model is temporarily overloaded. Please try again in a moment.";
    } else if (code === 429) {
      message = "Rate limit reached. Please try again shortly.";
    } else if (code === 401 || code === 403) {
      message = "Invalid Gemini API key. Check server configuration.";
    } else if (error instanceof SyntaxError) {
      message = "The AI returned an invalid response. Please try again.";
    }

    console.error(
      `[GEMINI] Analysis error (${code ?? "unknown"}):`,
      error?.message ?? error
    );

    return {
      success: false,
      message,
      errorCode: code ?? null,
    };
  }
}