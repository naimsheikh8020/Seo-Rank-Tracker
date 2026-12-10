import Analysis from "../../models/Analysis.js";
import User from "../../models/user.model.js";
import { analyzeSeoData } from "./geminiService.js";
import { assertPublicUrl, scrapeUrl } from "./scraperService.js";

// Normalize URL - BULLETPROOF VERSION
const normalizeUrl = (url) => {
  if (!url || typeof url !== "string") {
    throw new Error("URL is required");
  }

  // 1. Trim whitespace and remove any accidental duplicates like "https://https://"
  let input = url.trim().toLowerCase();
  input = input.replace(/^(https?:\/\/)+/i, "");

  // 2. Rebuild the URL safely
  const parsedUrl = new URL(`https://${input}`);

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
    
    // Map issues explicitly to ensure suggestions are saved
    analysis.issues = (aiData.issues ?? []).map((issue) => ({
      severity: issue.severity,
      category: issue.category,
      message: issue.message,
      recommendation: issue.recommendation,
      affectedPages: issue.affectedPages ?? [],
      suggestions: issue.suggestions ?? [],
    }));

    analysis.priorityActions = aiData.priorityActions ?? [];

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
  } catch (error) {
    // 👇 ADDED THIS LOG so you can see the exact reason in your terminal
    console.log("[ANALYSIS SERVICE] URL validation failed. Reason:", error.message);
    
    const err = new Error("Invalid or publicly inaccessible URL");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(userId);
  if (!user) {
    const error = new Error("User not found");
    error.statusCode = 404;
    throw error;
  }

  const now = new Date();
  const isPro = user.plan === "pro" && user.subscriptionStatus === "active";

  // 1. Check Limits
  if (isPro) {
    if (user.analysisCount >= 50) {
      const error = new Error("You have reached your limit of 50 scans this month.");
      error.statusCode = 403;
      throw error;
    }
  } else {
    if (user.analysisCount >= 1) {
      const error = new Error("Free users are limited to 1 lifetime scan. Please upgrade.");
      error.statusCode = 403;
      throw error;
    }
  }

  // 2. Deduct Scan ATOMICALLY (Guarantees the DB updates)
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { 
      $inc: { analysisCount: 1 }, 
      $set: { lastAnalysisDate: now } 
    },
    { new: true } // Returns the updated document
  );

  console.log(`[QUOTA] User ${updatedUser?.email} used a scan. Total used now: ${updatedUser?.analysisCount}`);

  // 3. Create Analysis
  const analysis = await Analysis.create({
    userId,
    url: normalizedUrl,
    status: "processing",
  });

  // Start background processing
  void processAnalysis(analysis._id);

  return analysis;
};