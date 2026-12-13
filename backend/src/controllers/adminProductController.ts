import type { Request, Response } from 'express';
import mongoose, { type QueryFilter, type Types } from 'mongoose';
import { InventoryMovement } from '../models/InventoryMovement';
import { Product, type IProduct } from '../models/Product';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { findCategoryByIdentifier } from '../utils/category';
import { buildPageMeta, firstString, getPagination } from '../utils/pagination';
import {
  parseBoolean,
  parseNonNegativeInteger,
  parseNonNegativeNumber,
  parseStringArray,
} from '../utils/parse';
import { readString } from '../utils/serializers';
import { persistImageDataUrl } from '../utils/imageStorage';
import { escapeRegex, slugify, uniqueSlug } from '../utils/slugify';
import { buildProductSort } from '../utils/sort';

const readImage = async (value: unknown): Promise<string> => {
  const image = readString(value);
  if (!image) return '';
  return persistImageDataUrl(image, 'products');
};

const findProduct = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid product id.');
  }

  const product = await Product.findById(id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }
  return product;
};

const buildSlug = async (
  name: string,
  requestedSlug: string | undefined,
  excludeId?: Types.ObjectId
): Promise<string> => {
  const exclude = excludeId ? { _id: { $ne: excludeId } } : {};

  if (requestedSlug) {
    const slug = slugify(requestedSlug);
    if (await Product.exists({ slug, ...exclude })) {
      throw new ApiError(409, 'Product slug is already in use.');
    }
    return slug;
  }

  return uniqueSlug(name, async (slug) => Boolean(await Product.exists({ slug, ...exclude })));
};

const applyProductFields = async (
  product: InstanceType<typeof Product>,
  body: Record<string, unknown>
): Promise<void> => {
  if (body.name !== undefined) {
    const name = readString(body.name);
    if (!name) throw new ApiError(400, 'Product name cannot be empty.');
    product.name = name;
  }

  if (body.slug !== undefined) {
    const requestedSlug = readString(body.slug);
    product.slug = await buildSlug(product.name, requestedSlug, product._id as Types.ObjectId);
  } else if (product.isNew && !product.slug) {
    product.slug = await buildSlug(product.name, undefined);
  }

  if (body.category !== undefined) {
    const identifier = readString(body.category);
    if (!identifier) throw new ApiError(400, 'Category is required.');
    const category = await findCategoryByIdentifier(identifier);
    if (!category) throw new ApiError(400, 'Category not found.');
    product.category = category._id;
  }

  if (body.price !== undefined) {
    product.price = parseNonNegativeNumber(body.price, 'price');
  }

  if (body.compareAtPrice !== undefined) {
    if (body.compareAtPrice === null || body.compareAtPrice === '') {
      product.compareAtPrice = null;
    } else {
      product.compareAtPrice = parseNonNegativeNumber(
        body.compareAtPrice,
        'compareAtPrice'
      );
    }
  }

  if (body.discountPercent !== undefined) {
    const discount = parseNonNegativeNumber(body.discountPercent, 'discountPercent');
    if (discount > 100) throw new ApiError(400, 'discountPercent cannot exceed 100.');
    product.discountPercent = discount;
  }

  if (body.stock !== undefined) {
    product.stock = parseNonNegativeInteger(body.stock, 'stock');
  }

  if (body.sizes !== undefined) {
    product.sizes = parseStringArray(body.sizes, 'sizes');
  }

  if (body.description !== undefined) {
    const description = readString(body.description);
    if (description.length > 5000) {
      throw new ApiError(400, 'Description is too long (maximum 5000 characters).');
    }
    product.description = description;
  }

  if (body.image !== undefined) {
    product.image = await readImage(body.image);
  }

  if (body.rating !== undefined) {
    const rating = parseNonNegativeNumber(body.rating, 'rating');
    if (rating > 5) throw new ApiError(400, 'rating cannot exceed 5.');
    product.rating = rating;
  }

  if (body.isFeatured !== undefined) {
    product.isFeatured = parseBoolean(body.isFeatured, 'isFeatured');
  }

  if (body.isActive !== undefined) {
    product.isActive = parseBoolean(body.isActive, 'isActive');
  }
};

export const listAdminProducts = asyncHandler(async (req: Request, res: Response) => {
  const pagination = getPagination(req.query, 20);
  const filter: QueryFilter<IProduct> = {};

  const search = firstString(req.query.q)?.trim();
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { slug: regex }, { description: regex }];
  }

  const categoryIdentifier = firstString(req.query.category);
  if (categoryIdentifier) {
    const category = await findCategoryByIdentifier(categoryIdentifier);
    if (!category) {
      res.json({ success: true, data: [], meta: buildPageMeta(pagination, 0) });
      return;
    }
    filter.category = category._id;
  }

  const status = firstString(req.query.status)?.toLowerCase();
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  const sort = buildProductSort(firstString(req.query.sort));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug isActive')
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

export const getAdminProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await findProduct(req.params.id);
  await product.populate('category', 'name slug isActive');

  res.json({ success: true, data: product });
});

export const createAdminProduct = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = readString(body.name);
  const categoryIdentifier = readString(body.category);

  if (!name) throw new ApiError(400, 'Product name is required.');
  if (!categoryIdentifier) throw new ApiError(400, 'Category is required.');
  if (body.price === undefined) throw new ApiError(400, 'Price is required.');

  const category = await findCategoryByIdentifier(categoryIdentifier);
  if (!category) throw new ApiError(400, 'Category not found.');

  const slug = await buildSlug(name, readString(body.slug) || undefined);
  const price = parseNonNegativeNumber(body.price, 'price');
  const compareAtPrice =
    body.compareAtPrice === undefined ||
    body.compareAtPrice === null ||
    body.compareAtPrice === ''
      ? null
      : parseNonNegativeNumber(body.compareAtPrice, 'compareAtPrice');
  const stock =
    body.stock === undefined ? 0 : parseNonNegativeInteger(body.stock, 'stock');
  const sizes = body.sizes === undefined ? [] : parseStringArray(body.sizes, 'sizes');

  const product = await Product.create({
    name,
    slug,
    category: category._id,
    price,
    compareAtPrice,
    stock,
    sizes,
    description: readString(body.description),
    image: await readImage(body.image),
    rating: body.rating === undefined ? 0 : parseNonNegativeNumber(body.rating, 'rating'),
    discountPercent:
      body.discountPercent === undefined
        ? 0
        : parseNonNegativeNumber(body.discountPercent, 'discountPercent'),
    isFeatured:
      body.isFeatured === undefined ? false : parseBoolean(body.isFeatured, 'isFeatured'),
    isActive:
      body.isActive === undefined ? true : parseBoolean(body.isActive, 'isActive'),
  });

  if (product.stock > 0) {
    await InventoryMovement.create({
      product: product._id,
      type: 'in',
      quantityChange: product.stock,
      previousStock: 0,
      newStock: product.stock,
      reason: 'Initial stock',
      createdBy: req.user?._id ?? null,
    });
  }

  await product.populate('category', 'name slug isActive');

  res.status(201).json({ success: true, data: product });
});

export const updateAdminProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await findProduct(req.params.id);
  const body = (req.body ?? {}) as Record<string, unknown>;
  const previousStock = product.stock;

  await applyProductFields(product, body);
  await product.save();

  if (product.stock !== previousStock) {
    try {
      await InventoryMovement.create({
        product: product._id,
        type: 'adjustment',
        quantityChange: product.stock - previousStock,
        previousStock,
        newStock: product.stock,
        reason: readString(body.stockReason) || 'Stock updated from product editor',
        createdBy: req.user?._id ?? null,
      });
    } catch (error) {
      console.error('[inventory] failed to record product stock adjustment:', error);
    }
  }

  await product.populate('category', 'name slug isActive');

  res.json({ success: true, data: product });
});

export const deleteAdminProduct = asyncHandler(async (req: Request, res: Response) => {
  const product = await findProduct(req.params.id);
  await product.deleteOne();

  res.json({ success: true, data: { id: String(product._id) } });
});
