import type { NextFunction, Request, Response } from "express";
import { HttpError } from "../errors/http-error.js";

type RateLimitBucket = {
  startedAt: number;
  count: number;
};

const maxTrackedClients = 10_000;

export function createAuthRateLimiter(limit: number, windowMs: number) {
  const buckets = new Map<string, RateLimitBucket>();

  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const clientIp = req.ip ?? req.socket.remoteAddress ?? "unknown";
    let bucket = buckets.get(clientIp);

    if (bucket && now - bucket.startedAt >= windowMs) {
      buckets.delete(clientIp);
      bucket = undefined;
    }

    if (!bucket) {
      if (buckets.size >= maxTrackedClients) {
        for (const [ip, entry] of buckets) {
          if (now - entry.startedAt >= windowMs) {
            buckets.delete(ip);
          }
        }

        if (buckets.size >= maxTrackedClients) {
          return next(new HttpError(
            503,
            "AUTH_RATE_LIMIT_CAPACITY",
            "Authentication is temporarily unavailable"
          ));
        }
      }

      bucket = { startedAt: now, count: 0 };
      buckets.set(clientIp, bucket);
    }

    bucket.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.startedAt + windowMs - now) / 1000));

    res.setHeader("RateLimit-Limit", limit);
    res.setHeader("RateLimit-Remaining", Math.max(0, limit - bucket.count));
    res.setHeader("RateLimit-Reset", Math.ceil((bucket.startedAt + windowMs) / 1000));

    if (bucket.count > limit) {
      res.setHeader("Retry-After", retryAfterSeconds);
      return next(new HttpError(
        429,
        "AUTH_RATE_LIMITED",
        "Too many authentication attempts. Try again later."
      ));
    }

    next();
  };
}
