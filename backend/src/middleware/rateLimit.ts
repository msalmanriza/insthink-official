import type { NextFunction, Request, Response } from 'express';
import { applyCorsHeaders } from '../config/cors';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  prefix: string;
  message?: string;
}

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 20_000;

const sweepExpired = (now: number): void => {
  if (buckets.size < MAX_BUCKETS / 2) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
};

/**
 * Small dependency-free fixed-window limiter. It is intentionally keyed by IP
 * and scope, and designed for a single Node process. Shared/serverless
 * deployments should replace the Map with Redis while keeping the same API.
 */
export const rateLimit = ({ windowMs, max, prefix, message }: RateLimitOptions) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    sweepExpired(now);

    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${prefix}:${ip}`;
    const existing = buckets.get(key);
    const bucket = existing && existing.resetAt > now ? existing : { count: 0, resetAt: now + windowMs };

    bucket.count += 1;
    buckets.set(key, bucket);

    const remaining = Math.max(0, max - bucket.count);
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));

    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(retryAfter));

    if (bucket.count > max) {
      res.setHeader('Retry-After', String(retryAfter));
      applyCorsHeaders(req, res);
      res.status(429).json({
        success: false,
        message:
          message ??
          'Too many requests. Please wait a moment before trying again.',
      });
      return;
    }

    next();
  };
};

export const apiLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 600,
  prefix: 'api',
  message: 'Too many requests. Please try again shortly.',
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  max: 10,
  prefix: 'auth-login',
  message: 'Too many sign-in attempts. Please wait 15 minutes and try again.',
});

export const registerLimiter = rateLimit({
  windowMs: 60 * 60_000,
  max: 8,
  prefix: 'auth-register',
  message: 'Too many account creation attempts. Please try again later.',
});

export const newsletterLimiter = rateLimit({
  windowMs: 60 * 60_000,
  max: 10,
  prefix: 'newsletter-subscribe',
  message: 'Too many newsletter signup attempts. Please try again later.',
});
