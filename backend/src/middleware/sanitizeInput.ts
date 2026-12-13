import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../utils/ApiError';

const BLOCKED_KEYS = new Set(['__proto__', 'prototype', 'constructor', 'toJSON']);
const MAX_DEPTH = 12;

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (value instanceof Date || Buffer.isBuffer(value)) return false;
  return true;
};

/**
 * Reject Mongo/JS operator keys anywhere in a JSON body, query string or route
 * params. Rejection (instead of silently stripping) makes injection attempts
 * visible and prevents downstream code from accidentally reading a partially
 * sanitised object.
 */
const assertSafeValue = (value: unknown, path: string, depth: number): void => {
  if (depth > MAX_DEPTH) {
    throw new ApiError(400, 'Request payload is nested too deeply.');
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => assertSafeValue(item, `${path}[${index}]`, depth + 1));
    return;
  }

  if (!isPlainObject(value)) return;

  for (const key of Object.keys(value)) {
    if (
      key.startsWith('$') ||
      key.includes('.') ||
      key.includes('\0') ||
      BLOCKED_KEYS.has(key)
    ) {
      throw new ApiError(400, 'Request contains an invalid field name.');
    }
    assertSafeValue(value[key], `${path}.${key}`, depth + 1);
  }
};

export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    assertSafeValue(req.body, 'body', 0);
    assertSafeValue(req.query, 'query', 0);
    assertSafeValue(req.params, 'params', 0);
    next();
  } catch (error) {
    next(error);
  }
};
