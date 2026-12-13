import type { Request, Response } from 'express';
import { NewsletterSubscriber } from '../models/NewsletterSubscriber';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPageMeta, getPagination } from '../utils/pagination';
import { readString } from '../utils/serializers';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;

export const subscribeNewsletter = asyncHandler(async (req: Request, res: Response) => {
  // Normalise before validating/lookup so "User@Example.com " and
  // "user@example.com" resolve to the same subscriber.
  const email = readString(req.body?.email).toLowerCase();

  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    throw new ApiError(400, 'Please enter a valid email address.');
  }

  const existing = await NewsletterSubscriber.exists({ email });
  if (existing) {
    res.json({
      success: true,
      data: { email, alreadySubscribed: true },
      message: 'This email is already subscribed to our newsletter.',
    });
    return;
  }

  try {
    const subscriber = await NewsletterSubscriber.create({ email });
    res.status(201).json({
      success: true,
      data: {
        email: subscriber.email,
        alreadySubscribed: false,
        createdAt: subscriber.createdAt,
      },
      message: 'Thanks for subscribing to the Insthink newsletter.',
    });
  } catch (error) {
    // Handle the race where two requests insert the same email at once.
    if ((error as { code?: number })?.code === 11000) {
      res.json({
        success: true,
        data: { email, alreadySubscribed: true },
        message: 'This email is already subscribed to our newsletter.',
      });
      return;
    }
    throw error;
  }
});

export const listNewsletterSubscribers = asyncHandler(async (req: Request, res: Response) => {
  const pagination = getPagination(req.query, 20);

  const [total, subscribers] = await Promise.all([
    NewsletterSubscriber.countDocuments(),
    NewsletterSubscriber.find()
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit)
      .lean(),
  ]);

  res.json({
    success: true,
    data: {
      total,
      subscribers: subscribers.map((subscriber) => ({
        id: String(subscriber._id),
        email: subscriber.email,
        createdAt: subscriber.createdAt,
      })),
    },
    meta: buildPageMeta(pagination, total),
  });
});
