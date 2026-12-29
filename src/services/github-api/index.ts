import axios, { isAxiosError } from "axios";
import {
  assertGithubRateLimitAvailable,
  getGithubRateLimitState,
  recordGithubRateLimit,
} from "./rate-limit";
import { readSessionStorageJson, writeSessionStorageJson } from "./storage";

const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 50;
const CACHE_STORAGE_KEY = "github-api-cache-v1";

interface CacheEntry {
  expiresAt: number;
  value: unknown;
}

const restoreCache = (): Map<string, CacheEntry> => {
  const storedCache = readSessionStorageJson(CACHE_STORAGE_KEY);
  if (typeof storedCache !== "object" || storedCache === null) {
    return new Map();
  }

  const now = Date.now();
  const entries = Object.entries(storedCache).filter(
    (entry): entry is [string, CacheEntry] => {
      const value = entry[1];
      return (
        typeof value === "object" &&
        value !== null &&
        "expiresAt" in value &&
        typeof value.expiresAt === "number" &&
        value.expiresAt > now &&
        "value" in value
      );
    },
  );

  return new Map(entries.slice(-MAX_CACHE_ENTRIES));
};

const responseCache = restoreCache();
const inFlightRequests = new Map<string, Promise<unknown>>();

const persistCache = (): void => {
  writeSessionStorageJson(
    CACHE_STORAGE_KEY,
    Object.fromEntries(responseCache.entries()),
  );
};

const cacheResponse = (url: string, value: unknown): void => {
  if (responseCache.has(url)) {
    responseCache.delete(url);
  } else if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    if (oldestKey !== undefined) {
      responseCache.delete(oldestKey);
    }
  }

  responseCache.set(url, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    value,
  });
  persistCache();
};

export const githubGet = async <T>(url: string): Promise<T> => {
  const cached = responseCache.get(url);
  if (cached) {
    if (cached.expiresAt > Date.now()) {
      responseCache.delete(url);
      responseCache.set(url, cached);
      return cached.value as T;
    }

    responseCache.delete(url);
    persistCache();
  }

  const inFlight = inFlightRequests.get(url);
  if (inFlight) {
    return inFlight as Promise<T>;
  }

  assertGithubRateLimitAvailable();

  const request = axios
    .get<T>(url, {
      headers: { Accept: "application/vnd.github+json" },
    })
    .then((response) => {
      recordGithubRateLimit(response.headers);
      cacheResponse(url, response.data);
      return response.data;
    })
    .catch((error: unknown) => {
      if (isAxiosError(error) && error.response) {
        recordGithubRateLimit(error.response.headers);
      }
      throw error;
    })
    .finally(() => {
      inFlightRequests.delete(url);
    });

  inFlightRequests.set(url, request);
  return request;
};

export { getGithubRateLimitState };
export {
  getGithubRateLimitRetryAt,
  isGithubRateLimitError,
} from "./rate-limit";
