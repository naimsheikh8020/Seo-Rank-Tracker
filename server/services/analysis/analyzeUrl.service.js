import Analysis from "../../models/Analysis.js";
import { analyzeSeoData } from "./geminiService.js";
import { assertPublicUrl, scrapeUrl } from "./scraperService.js";

// Normalize URL
const normalizeUrl = (url) => {
  const input = url.trim();

  const parsedUrl = new URL(
    /^https?:\/\//i.test(input) ? input : `https://${input}`
  );

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are allowed");
  }

  if (!parsedUrl.hostname || !parsedUrl.hostname.includes(".")) {
    throw new Error("Invalid website URL");
  }

  return parsedUrl.href;
};

// Background analysis processor
const processAnalysis = async (analysisId) => {
  try {
    const analysis = await Analysis.findById(analysisId);

    if (!analysis) return;

    // Step 1: Scrape website
    const scrapeResult = await scrapeUrl(analysis.url);

    if (!scrapeResult?.success) {
      throw new Error(
        scrapeResult?.message || "Website scraping failed"
      );
    }

    const scrapedData = scrapeResult.data;

    // Step 2: Gemini SEO analysis
    const aiResult = await analyzeSeoData(scrapedData);

    if (!aiResult?.success) {
      throw new Error(
        aiResult?.message || "Gemini analysis failed"
      );
    }

    const aiData = aiResult.data;

    // Step 3: Save results
    analysis.overallScore = aiData.overallScore ?? 0;

    analysis.categories = {
      seo: aiData.categories?.seo ?? 0,
      performance: aiData.categories?.performance ?? 0,
      accessibility: aiData.categories?.accessibility ?? 0,
      bestPractices: aiData.categories?.bestPractices ?? 0,
    };

    analysis.metaData = scrapedData.metaData ?? {};
    analysis.headings = scrapedData.headings ?? {};
    analysis.links = scrapedData.links ?? {};
    analysis.images = scrapedData.images ?? {};
    analysis.pages = (scrapedData.pages ?? []).map((page) => ({
      url: page.url,
      success: page.success,
      statusCode: page.statusCode,
      errorMessage: page.errorMessage ?? null,
      title: page.metaData?.title ?? "",
      description: page.metaData?.description ?? "",
      loadTime: page.loadTime ?? null,
      pageSize: page.pageSize ?? null,
      wordCount: page.wordCount ?? null,
    }));

    analysis.keywords = (aiData.keywords ?? []).slice(0, 50);
    analysis.issues = aiData.issues ?? [];
    analysis.priorityActions = aiData.priorityActions ?? [];   // ← NEW

    analysis.loadTime = scrapedData.loadTime ?? 0;
    analysis.pageSize = scrapedData.pageSize ?? 0;
    analysis.wordCount = scrapedData.wordCount ?? 0;

    analysis.status = "completed";
    analysis.errorMessage = null;
    analysis.completedAt = new Date();

    await analysis.save();

    console.log(`[ANALYSIS] Completed: ${analysisId}`);
  } catch (error) {
    console.error(
      `[ANALYSIS] Processing failed (${analysisId}):`,
      error.message
    );

    await Analysis.findByIdAndUpdate(analysisId, {
      $set: {
        status: "failed",
        errorMessage: error.message || "Analysis failed",
      },
    }).catch((saveError) => {
      console.error(
        "[ANALYSIS] Failed to update status:",
        saveError.message
      );
    });
  }
};

// Start analysis
export const analyzeUrlService = async (userId, url) => {
  let normalizedUrl;

  try {
    normalizedUrl = normalizeUrl(url);
    await assertPublicUrl(normalizedUrl);
  } catch {
    const error = new Error("Invalid or publicly inaccessible URL");
    error.statusCode = 400;
    throw error;
  }

  const analysis = await Analysis.create({
    userId,
    url: normalizedUrl,
    status: "processing",
  });

  // Start background processing
  void processAnalysis(analysis._id);

  return analysis;
};