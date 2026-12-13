import type { Request, Response } from 'express';
import mongoose, { type QueryFilter } from 'mongoose';
import {
  INVENTORY_MOVEMENT_TYPES,
  LOW_STOCK_THRESHOLD,
  type InventoryMovementType,
} from '../constants';
import {
  InventoryMovement,
  type IInventoryMovement,
} from '../models/InventoryMovement';
import { Product } from '../models/Product';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPageMeta, firstString, getPagination } from '../utils/pagination';
import { parseNonNegativeInteger } from '../utils/parse';
import { readString } from '../utils/serializers';

export const listInventory = asyncHandler(async (req: Request, res: Response) => {
  const pagination = getPagination(req.query, 20);
  const filter: QueryFilter<IInventoryMovement> = {};

  const type = firstString(req.query.type)?.trim();
  if (type) {
    if (!INVENTORY_MOVEMENT_TYPES.includes(type as InventoryMovementType)) {
      throw new ApiError(400, 'Invalid inventory movement type.');
    }
    filter.type = type as InventoryMovementType;
  }

  const productId = firstString(req.query.productId)?.trim();
  if (productId) {
    if (!mongoose.isValidObjectId(productId)) {
      throw new ApiError(400, 'Invalid product id.');
    }
    filter.product = productId;
  }

  const [movements, total, products] = await Promise.all([
    InventoryMovement.find(filter)
      .populate('product', 'name slug image stock price isActive')
      .populate('referenceOrder', 'orderNumber status')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    InventoryMovement.countDocuments(filter),
    Product.find()
      .populate('category', 'name slug')
      .select('name slug image stock price isActive category')
      .sort({ name: 1 }),
  ]);

  const summary = {
    totalProducts: products.length,
    totalStock: products.reduce((sum, product) => sum + product.stock, 0),
    lowStockCount: products.filter((product) => product.stock <= LOW_STOCK_THRESHOLD)
      .length,
    lowStockThreshold: LOW_STOCK_THRESHOLD,
  };

  res.json({
    success: true,
    data: { movements, products, summary },
    meta: buildPageMeta(pagination, total),
  });
});

export const adjustInventory = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const type = readString(body.type) as InventoryMovementType;
  const productId = readString(body.productId ?? body.product);

  if (!INVENTORY_MOVEMENT_TYPES.includes(type)) {
    throw new ApiError(400, 'type must be one of: in, out, adjustment.');
  }

  if (!productId || !mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, 'A valid productId is required.');
  }

  const rawQuantity =
    body.quantity ?? (type === 'adjustment' ? body.newStock : undefined);
  const quantity = parseNonNegativeInteger(rawQuantity, 'quantity');
  const reason =
    readString(body.reason) ||
    (type === 'in' ? 'Restock' : type === 'out' ? 'Stock out' : 'Stocktake adjustment');
  if (reason.length > 300) {
    throw new ApiError(400, 'Reason is too long (maximum 300 characters).');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const previousStock = product.stock;
  let updated;

  if (type === 'adjustment') {
    updated = await Product.findOneAndUpdate(
      { _id: product._id, stock: previousStock },
      { $set: { stock: quantity } },
      { returnDocument: 'after' }
    );
  } else {
    if (type === 'out' && quantity > previousStock) {
      throw new ApiError(409, 'Cannot remove more stock than is available.');
    }

    updated = await Product.findOneAndUpdate(
      { _id: product._id, stock: previousStock },
      { $inc: { stock: type === 'in' ? quantity : -quantity } },
      { returnDocument: 'after' }
    );
  }

  if (!updated) {
    throw new ApiError(409, 'Stock changed while processing. Please retry.');
  }

  try {
    const movement = await InventoryMovement.create({
      product: updated._id,
      type,
      quantityChange: updated.stock - previousStock,
      previousStock,
      newStock: updated.stock,
      reason,
      createdBy: req.user?._id ?? null,
    });

    await updated.populate('category', 'name slug');

    res.status(201).json({ success: true, data: { product: updated, movement } });
  } catch (error) {
    await Product.updateOne(
      { _id: updated._id },
      { $set: { stock: previousStock } }
    ).catch(() => undefined);
    throw error;
  }
});
