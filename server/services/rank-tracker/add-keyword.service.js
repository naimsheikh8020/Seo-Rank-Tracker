// server/services/rank-tracker/add-keyword.service.js

import KeywordTracking from "../../models/keywordTracking.js";
import { keywordTracking } from "./keyword-tracking.service.js";
import { normalizeKeyword } from "./serp-extraction.js";

export async function addKeywordService(
  userId,
  input,
  runKeywordCheck = keywordTracking
) {
  const { keyword, url } = input;

  if (typeof url !== "string" || !url.trim()) {
    throw new Error("Keyword and URL are required");
  }

  const cleanKeyword = normalizeKeyword(keyword);
  if (!cleanKeyword) {
    throw new Error("Keyword and URL are required");
  }

  let parsedUrl;
  try {
    const normalizedInput = /^https?:\/\//i.test(url)
      ? url.trim()
      : `https://${url.trim()}`;
    parsedUrl = new URL(normalizedInput);
    if (!["http:", "https:"].includes(parsedUrl.protocol)) throw new Error();
    if (!parsedUrl.hostname.includes(".")) throw new Error();
  } catch {
    throw new Error("Invalid URL format");
  }

  const domain = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
  const normalizedUrl = parsedUrl.origin + parsedUrl.pathname;

  let tracking;
  let isNew = true;

  try {
    tracking = await KeywordTracking.create({
      userId,
      keyword: cleanKeyword,
      url: normalizedUrl,
      domain,
      status: "checking",
    });
  } catch (error) {
    if (error?.code !== 11000) throw error;

    tracking = await KeywordTracking.findOne({
      userId,
      keyword: cleanKeyword,
      domain,
    });

    if (!tracking) {
      throw new Error(
        "You are already tracking this keyword for the given domain"
      );
    }

    if (tracking.status === "checking") {
      throw new Error(
        "A ranking check for this keyword is already in progress"
      );
    }

    isNew = false;
    tracking.status = "checking";
    tracking.url = normalizedUrl;
    await tracking.save();
  }

  const responseTracking = tracking.toObject();

  void Promise.resolve()
    .then(() => runKeywordCheck(tracking))
    .catch((error) => {
      console.error("Background initial ranking check failed:", error);
    });

  return { tracking: responseTracking, isNew };
}