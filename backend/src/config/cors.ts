import type { CorsOptions } from 'cors';
import type { Request, Response } from 'express';
import { env } from './env';
import { ApiError } from '../utils/ApiError';

const normalizeOrigin = (origin: string): string =>
  origin.trim().replace(/\/+$/, '').toLowerCase();

/**
 * Parse CORS_ORIGIN once at startup: comma-separated, trimmed, trailing
 * slashes removed, lower-cased so comparisons are case-insensitive.
 */
export const allowedOrigins: readonly string[] = Array.from(
  new Set(env.CORS_ORIGIN.split(',').map(normalizeOrigin).filter(Boolean))
);

if (allowedOrigins.length === 0) {
  throw new Error('CORS_ORIGIN must contain at least one explicit origin.');
}

if (allowedOrigins.includes('*')) {
  throw new Error(
    'CORS_ORIGIN must list explicit origins. Wildcards are not allowed when authorization credentials are used.'
  );
}

export const isOriginAllowed = (origin: string | undefined): boolean => {
  // Same-origin/server-to-server requests have no Origin header.
  if (!origin) return true;
  return allowedOrigins.includes(normalizeOrigin(origin));
};

export const getRequestOrigin = (req: Request): string | undefined => {
  const origin = req.headers.origin;
  return Array.isArray(origin) ? origin[0] : origin;
};

/**
 * Re-apply CORS headers for allowed origins on responses that are sent outside
 * the regular CORS middleware flow (error handler, rate limiter). It never adds
 * headers for origins that are not in the allow-list.
 */
export const applyCorsHeaders = (req: Request, res: Response): void => {
  const origin = getRequestOrigin(req);
  if (!origin || !isOriginAllowed(origin)) return;

  if (!res.getHeader('Access-Control-Allow-Origin')) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }
  res.vary('Origin');
};

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      callback(null, true);
      return;
    }
    callback(new ApiError(403, 'This origin is not allowed by CORS.'));
  },
  credentials: true,
  maxAge: 600,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
