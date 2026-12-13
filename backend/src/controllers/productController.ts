import type { Request, Response } from 'express';
import mongoose, { type QueryFilter } from 'mongoose';
import { Category, type ICategory } from '../models/Category';
import { Product, type IProduct } from '../models/Product';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { findCategoryByIdentifier } from '../utils/category';
import { buildPageMeta, firstString, getPagination } from '../utils/pagination';
import { escapeRegex } from '../utils/slugify';
import { buildProductSort } from '../utils/sort';

export const listPublicProducts = asyncHandler(async (req: Request, res: Response) => {
  const pagination = getPagination(req.query, 20);
  const filter: QueryFilter<IProduct> = { isActive: true };

  const categoryIdentifier = firstString(req.query.category);
  if (categoryIdentifier) {
    const category = await findCategoryByIdentifier(categoryIdentifier);
    if (!category || !category.isActive) {
      res.json({
        success: true,
        data: [],
        meta: buildPageMeta(pagination, 0),
      });
      return;
    }
    filter.category = category._id;
  } else {
    const activeCategories = await Category.find({ isActive: true }).select('_id').lean();
    filter.category = { $in: activeCategories.map((category) => category._id) };
  }

  const search = firstString(req.query.q)?.trim();
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  if (firstString(req.query.featured) === 'true') {
    filter.isFeatured = true;
  }

  const sort = buildProductSort(firstString(req.query.sort));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sort)
      .skip(pagination.skip)
      .limit(pagination.limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: products,
    meta: buildPageMeta(pagination, total),
  });
});

export const getPublicProduct = asyncHandler(async (req: Request, res: Response) => {
  const identifier = req.params.id;
  const filter: QueryFilter<IProduct> = mongoose.isValidObjectId(identifier)
    ? { _id: identifier }
    : { slug: identifier.toLowerCase() };

  const product = await Product.findOne({ ...filter, isActive: true }).populate(
    'category',
    'name slug description isActive'
  );

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const category = product.category as unknown as ICategory;
  if (!category || !category.isActive) {
    throw new ApiError(404, 'Product not found.');
  }

  res.json({ success: true, data: product });
});
