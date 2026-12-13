import type { Request, Response } from 'express';
import { Category } from '../models/Category';
import { Product } from '../models/Product';
import { asyncHandler } from '../utils/asyncHandler';

export const listPublicCategories = asyncHandler(async (_req: Request, res: Response) => {
  const [categories, counts] = await Promise.all([
    Category.find({ isActive: true }).sort({ name: 1 }).lean(),
    Product.aggregate<{ _id: unknown; count: number }>([
      { $match: { isActive: true } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countByCategory = new Map(counts.map((item) => [String(item._id), item.count]));

  const data = categories.map((category) => ({
    ...category,
    productCount: countByCategory.get(String(category._id)) ?? 0,
  }));

  res.json({ success: true, data });
});
