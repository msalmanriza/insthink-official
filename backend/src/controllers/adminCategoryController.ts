import type { Request, Response } from 'express';
import mongoose, { type Types } from 'mongoose';
import { Category, type ICategory } from '../models/Category';
import { Product } from '../models/Product';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { parseBoolean } from '../utils/parse';
import { readString } from '../utils/serializers';
import { persistImageDataUrl } from '../utils/imageStorage';
import { escapeRegex, slugify, uniqueSlug } from '../utils/slugify';

const readImage = async (value: unknown): Promise<string> => {
  const image = readString(value);
  if (!image) return '';
  return persistImageDataUrl(image, 'categories');
};

const findCategory = async (id: string): Promise<ICategory> => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid category id.');
  }

  const category = await Category.findById(id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }
  return category;
};

const buildSlug = async (
  name: string,
  requestedSlug: string | undefined,
  excludeId?: Types.ObjectId
): Promise<string> => {
  const exclude = excludeId ? { _id: { $ne: excludeId } } : {};

  if (requestedSlug) {
    const slug = slugify(requestedSlug);
    if (await Category.exists({ slug, ...exclude })) {
      throw new ApiError(409, 'Category slug is already in use.');
    }
    return slug;
  }

  return uniqueSlug(name, async (slug) => Boolean(await Category.exists({ slug, ...exclude })));
};

const assertNameAvailable = async (name: string, excludeId?: Types.ObjectId): Promise<void> => {
  const filter = {
    name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  };

  if (await Category.exists(filter)) {
    throw new ApiError(409, 'A category with this name already exists.');
  }
};

export const listAdminCategories = asyncHandler(async (_req: Request, res: Response) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate<{ _id: unknown; count: number }>([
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

export const getAdminCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await findCategory(req.params.id);
  res.json({ success: true, data: category });
});

export const createAdminCategory = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = readString(body.name);

  if (!name) throw new ApiError(400, 'Category name is required.');
  await assertNameAvailable(name);

  const slug = await buildSlug(name, readString(body.slug) || undefined);

  const category = await Category.create({
    name,
    slug,
    description: readString(body.description),
    image: await readImage(body.image),
    isActive:
      body.isActive === undefined ? true : parseBoolean(body.isActive, 'isActive'),
  });

  res.status(201).json({ success: true, data: category });
});

export const updateAdminCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await findCategory(req.params.id);
  const body = (req.body ?? {}) as Record<string, unknown>;

  if (body.name !== undefined) {
    const name = readString(body.name);
    if (!name) throw new ApiError(400, 'Category name cannot be empty.');
    await assertNameAvailable(name, category._id as Types.ObjectId);
    category.name = name;
  }

  if (body.slug !== undefined) {
    const requestedSlug = readString(body.slug);
    if (!requestedSlug) throw new ApiError(400, 'Category slug cannot be empty.');
    category.slug = await buildSlug(
      category.name,
      requestedSlug,
      category._id as Types.ObjectId
    );
  }

  if (body.description !== undefined) {
    category.description = readString(body.description);
  }

  if (body.image !== undefined) {
    category.image = await readImage(body.image);
  }

  if (body.isActive !== undefined) {
    category.isActive = parseBoolean(body.isActive, 'isActive');
  }

  await category.save();

  res.json({ success: true, data: category });
});

export const deleteAdminCategory = asyncHandler(async (req: Request, res: Response) => {
  const category = await findCategory(req.params.id);
  const productCount = await Product.countDocuments({ category: category._id });

  if (productCount > 0) {
    throw new ApiError(
      409,
      'This category still has products. Reassign or deactivate them before deleting.'
    );
  }

  await category.deleteOne();

  res.json({ success: true, data: { id: String(category._id) } });
});
