import { isAxiosError } from "axios";
import type { AxiosResponse } from "axios";
import { readSessionStorageJson, writeSessionStorageJson } from "./storage";

type GithubResponseHeaders = AxiosResponse["headers"];
const RATE_LIMIT_STORAGE_KEY = "github-api-rate-limit-v1";

export interface GithubRateLimitState {
  limit: number | null;
  remaining: number | null;
  resetAt: number | null;
  retryAt: number | null;
  updatedAt: number | null;
}

export class GitHubRateLimitError extends Error {
  readonly retryAt: number | null;

  constructor(retryAt: number | null) {
    super("GitHub API rate limit reached");
    this.name = "GitHubRateLimitError";
    this.retryAt = retryAt;
  }
}

const emptyRateLimitState: GithubRateLimitState = {
  limit: null,
  remaining: null,
  resetAt: null,
  retryAt: null,
  updatedAt: null,
};

const restoreRateLimitState = (): GithubRateLimitState => {
  const storedState = readSessionStorageJson(RATE_LIMIT_STORAGE_KEY);
  if (typeof storedState !== "object" || storedState === null) {
    return { ...emptyRateLimitState };
  }

  const state = storedState as Partial<GithubRateLimitState>;
  const getNumber = (value: unknown): number | null =>
    typeof value === "number" && Number.isFinite(value) ? value : null;

  return {
    limit: getNumber(state.limit),
    remaining: getNumber(state.remaining),
    resetAt: getNumber(state.resetAt),
    retryAt: getNumber(state.retryAt),
    updatedAt: getNumber(state.updatedAt),
  };
};

let rateLimitState = restoreRateLimitState();

const readHeaderNumber = (
  headers: GithubResponseHeaders,
  name: string,
): number | null => {
  const value =
    "get" in headers && typeof headers.get === "function"
      ? headers.get(name)
      : headers[name];
  if (value === undefined || value === null) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const recordGithubRateLimit = (headers: GithubResponseHeaders): void => {
  const limit = readHeaderNumber(headers, "x-ratelimit-limit");
  const remaining = readHeaderNumber(headers, "x-ratelimit-remaining");
  const reset = readHeaderNumber(headers, "x-ratelimit-reset");
  const retryAfter = readHeaderNumber(headers, "retry-after");
  const now = Date.now();

  if (
    limit === null &&
    remaining === null &&
    reset === null &&
    retryAfter === null
  ) {
    return;
  }

  rateLimitState = {
    limit: limit ?? rateLimitState.limit,
    remaining: remaining ?? rateLimitState.remaining,
    resetAt: reset === null ? rateLimitState.resetAt : reset * 1000,
    retryAt:
      retryAfter === null ? rateLimitState.retryAt : now + retryAfter * 1000,
    updatedAt: now,
  };
  writeSessionStorageJson(RATE_LIMIT_STORAGE_KEY, rateLimitState);
};

export const getGithubRateLimitState = (): GithubRateLimitState => ({
  ...rateLimitState,
});

export const getGithubRateLimitRetryAt = (): number | null => {
  const now = Date.now();

  if (rateLimitState.retryAt !== null && rateLimitState.retryAt > now) {
    return rateLimitState.retryAt;
  }

  if (
    rateLimitState.remaining === 0 &&
    rateLimitState.resetAt !== null &&
    rateLimitState.resetAt > now
  ) {
    return rateLimitState.resetAt;
  }

  return null;
};

export const assertGithubRateLimitAvailable = (): void => {
  const retryAt = getGithubRateLimitRetryAt();
  if (retryAt !== null) {
    throw new GitHubRateLimitError(retryAt);
  }
};

export const isGithubRateLimitError = (error: unknown): boolean => {
  if (error instanceof GitHubRateLimitError) {
    return true;
  }

  if (!isAxiosError(error) || !error.response) {
    return false;
  }

  const status = error.response.status;
  const message =
    typeof error.response.data?.message === "string"
      ? error.response.data.message.toLowerCase()
      : "";
  const remaining = readHeaderNumber(
    error.response.headers,
    "x-ratelimit-remaining",
  );
  const hasRetryAfter =
    readHeaderNumber(error.response.headers, "retry-after") !== null;

  return (
    status === 429 ||
    (status === 403 &&
      (remaining === 0 || hasRetryAfter || message.includes("rate limit")))
  );
};
