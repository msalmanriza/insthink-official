import type { ErrorRequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { isProduction } from '../config/env';
import { applyCorsHeaders } from '../config/cors';
import { ApiError } from '../utils/ApiError';

interface MongoDuplicateError {
  code?: number;
  keyValue?: Record<string, unknown>;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let message = isProduction ? 'Internal server error' : 'Something went wrong';
  let errors: unknown;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if ((err as MongoDuplicateError)?.code === 11000) {
    statusCode = 409;
    const fields = Object.keys((err as MongoDuplicateError).keyValue ?? {});
    message = fields.length
      ? `A record with the same ${fields.join(', ')} already exists`
      : 'A record with the same value already exists';
  } else if (err instanceof jwt.TokenExpiredError) {
    statusCode = 401;
    message = 'Token has expired';
  } else if (err instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    message = 'Invalid token';
  } else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    message = 'Malformed JSON request body';
  } else if (
    typeof (err as { status?: unknown })?.status === 'number' &&
    (err as { status: number }).status >= 400 &&
    (err as { status: number }).status < 600
  ) {
    statusCode = (err as { status: number }).status;
    message = err instanceof Error ? err.message : 'Request failed';
  } else if (err instanceof Error && err.message) {
    message = isProduction ? 'Internal server error' : err.message;
  }

  if (statusCode >= 500) {
    console.error('[error]', err);
  }

  const body: Record<string, unknown> = { success: false, message };
  if (errors !== undefined) body.errors = errors;

  // Keep CORS headers on 4xx/5xx responses for allowed origins so the browser
  // surfaces the real error instead of masking it as a CORS failure.
  applyCorsHeaders(req, res);
  res.status(statusCode).json(body);
};
