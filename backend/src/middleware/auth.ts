import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import type { UserRole } from '../constants';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { verifyToken } from '../utils/jwt';

export const protect = asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;

  if (!header) {
    throw new ApiError(401, 'Not authorized. A Bearer token is required.');
  }

  const match = /^Bearer\s+(.+)$/i.exec(header);
  const token = match?.[1]?.trim();
  if (!token) {
    throw new ApiError(401, 'Not authorized. A Bearer token is required.');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token.');
  }

  if (!mongoose.isValidObjectId(payload.id)) {
    throw new ApiError(401, 'Invalid or expired token.');
  }

  const user = await User.findById(payload.id);
  if (!user) {
    throw new ApiError(401, 'The user belonging to this token no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account has been disabled.');
  }

  req.user = user;
  next();
});

export const authorize = (...roles: UserRole[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new ApiError(401, 'Not authorized.'));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new ApiError(403, 'You do not have permission to perform this action.'));
      return;
    }

    next();
  };
};
