import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { env } from '../config/env';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { signToken } from '../utils/jwt';
import { readString, serializeUser } from '../utils/serializers';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_NAME_LENGTH = 120;
const MAX_PASSWORD_LENGTH = 128;
const MAX_PHONE_LENGTH = 40;
const MAX_ADDRESS_LENGTH = 300;

// Comparing against a real hash for unknown accounts avoids a timing oracle
// that would reveal whether an email is registered.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  'insthink-dummy-password',
  Math.max(10, env.BCRYPT_ROUNDS)
);

const readEmail = (value: unknown): string => {
  const email = readString(value).toLowerCase();
  if (
    !email ||
    email.length > MAX_EMAIL_LENGTH ||
    !EMAIL_PATTERN.test(email)
  ) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }
  return email;
};

const readPassword = (value: unknown): string => {
  const password = typeof value === 'string' ? value : '';
  if (!password || password.length < 6 || password.length > MAX_PASSWORD_LENGTH) {
    throw new ApiError(400, 'Password must be between 6 and 128 characters long.');
  }
  return password;
};

export const register = asyncHandler(async (req: Request, res: Response) => {
  const name = readString(req.body?.name);
  const email = readEmail(req.body?.email);
  const password = readPassword(req.body?.password);
  const phone = readString(req.body?.phone);
  const address = readString(req.body?.address);

  if (!name) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (name.length > MAX_NAME_LENGTH) {
    throw new ApiError(400, 'Name is too long.');
  }
  if (phone.length > MAX_PHONE_LENGTH || address.length > MAX_ADDRESS_LENGTH) {
    throw new ApiError(400, 'One or more profile fields are too long.');
  }

  const existing = await User.exists({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    address,
    role: 'user',
  });

  const token = signToken(String(user._id), user.role);

  res.status(201).json({
    success: true,
    data: { user: serializeUser(user), token },
  });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const email = readEmail(req.body?.email);
  const password = readPassword(req.body?.password);

  const user = await User.findOne({ email }).select('+password');
  const passwordMatches = await bcrypt.compare(
    password,
    user?.password ?? DUMMY_PASSWORD_HASH
  );

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account has been disabled.');
  }

  const token = signToken(String(user._id), user.role);

  res.json({
    success: true,
    data: { user: serializeUser(user), token },
  });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authorized.');
  }

  res.json({
    success: true,
    data: { user: serializeUser(req.user) },
  });
});
