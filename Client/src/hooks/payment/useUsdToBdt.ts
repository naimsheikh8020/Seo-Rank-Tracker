import { useEffect, useState } from "react";

const CACHE_KEY = "usd_bdt_rate";
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const FALLBACK_RATE = 120;

interface CachedRate {
  rate: number;
  fetchedAt: number;
}

function readCache(): number | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;

    const parsed: CachedRate = JSON.parse(cached);
    if (Date.now() - parsed.fetchedAt < CACHE_TTL_MS) {
      return parsed.rate;
    }
  } catch {
    // ignore corrupt cache
  }
  return null;
}

function writeCache(rate: number) {
  try {
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ rate, fetchedAt: Date.now() })
    );
  } catch {
    // ignore write failures (private mode, quota, etc.)
  }
}

export function useUsdToBdt() {
  // ✅ Lazy initializer — reads cache during the FIRST render, no effect needed
  const [rate, setRate] = useState<number | null>(() => readCache());
  const [loading, setLoading] = useState<boolean>(() => readCache() === null);

  useEffect(() => {
    // If cache already provided a rate, nothing to fetch
    if (rate !== null) return;

    let cancelled = false;

    async function fetchRate() {
      try {
        const res = await fetch("https://open.er-api.com/v6/latest/USD");
        const data = await res.json();
        const bdt = data?.rates?.BDT;

        if (!cancelled) {
          const value = typeof bdt === "number" ? bdt : FALLBACK_RATE;
          setRate(value);
          writeCache(value);
        }
      } catch (err) {
        console.warn("[FX] Failed to fetch USD→BDT rate:", err);
        if (!cancelled) setRate(FALLBACK_RATE);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchRate();
    return () => { cancelled = true; };
  }, [rate]); // only re-runs if rate is still null

  return { rate, loading };
}