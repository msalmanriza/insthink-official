import type { Request, Response } from 'express';
import mongoose, { type QueryFilter, type Types } from 'mongoose';
import {
  FREE_SHIPPING_THRESHOLD,
  ORDER_STATUSES,
  SHIPPING_METHODS,
  type OrderStatus,
  type ShippingMethod,
} from '../constants';
import { InventoryMovement } from '../models/InventoryMovement';
import {
  Order,
  type IOrder,
  type IOrderItem,
  type IShippingAddress,
} from '../models/Order';
import { Payment, type IPayment } from '../models/Payment';
import { Product, type IProduct } from '../models/Product';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPageMeta, firstString, getPagination } from '../utils/pagination';
import { parseNonNegativeInteger } from '../utils/parse';
import { readString } from '../utils/serializers';

interface ParsedItem {
  productId: string;
  size: string;
  quantity: number;
}

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

const generateOrderNumber = (): string => {
  const time = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `TN-${time}${random}`;
};

const FIELD_LIMITS: Record<keyof IShippingAddress, number> = {
  fullName: 120,
  phone: 40,
  street: 200,
  city: 100,
  postalCode: 20,
  notes: 500,
};

const parseShippingAddress = (value: unknown): IShippingAddress => {
  if (!value || typeof value !== 'object') {
    throw new ApiError(400, 'shippingAddress is required.');
  }

  const input = value as Record<string, unknown>;
  const address: IShippingAddress = {
    fullName: readString(input.fullName),
    phone: readString(input.phone),
    street: readString(input.street),
    city: readString(input.city),
    postalCode: readString(input.postalCode),
    notes: readString(input.notes),
  };

  const required: Array<keyof IShippingAddress> = [
    'fullName',
    'phone',
    'street',
    'city',
    'postalCode',
  ];

  const missing = required.filter((field) => !address[field]);
  if (missing.length > 0) {
    throw new ApiError(400, `shippingAddress.${missing[0]} is required.`);
  }

  for (const field of Object.keys(address) as Array<keyof IShippingAddress>) {
    if (address[field].length > FIELD_LIMITS[field]) {
      throw new ApiError(400, `shippingAddress.${field} is too long.`);
    }
  }

  return address;
};

const parseShippingMethod = (value: unknown): ShippingMethod => {
  const method = readString(value) || 'Standard Shipping';
  if (!Object.prototype.hasOwnProperty.call(SHIPPING_METHODS, method)) {
    throw new ApiError(400, 'Invalid shipping method.');
  }
  return method as ShippingMethod;
};

const parseItems = (value: unknown): ParsedItem[] => {
  if (!Array.isArray(value) || value.length === 0) {
    throw new ApiError(400, 'At least one order item is required.');
  }

  return value.map((raw, index) => {
    if (!raw || typeof raw !== 'object') {
      throw new ApiError(400, `items[${index}] is invalid.`);
    }

    const item = raw as Record<string, unknown>;
    const productId = readString(item.product ?? item.productId);
    const size = readString(item.size);
    const quantity = parseNonNegativeInteger(
      item.quantity ?? item.qty,
      `items[${index}].quantity`
    );

    if (!productId || !mongoose.isValidObjectId(productId)) {
      throw new ApiError(400, `items[${index}].product is invalid.`);
    }
    if (quantity < 1) {
      throw new ApiError(400, `items[${index}].quantity must be at least 1.`);
    }
    if (!size) {
      throw new ApiError(400, `items[${index}].size is required.`);
    }

    return { productId, size, quantity };
  });
};

export const createOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authorized.');
  }

  const items = parseItems(req.body?.items);
  const shippingAddress = parseShippingAddress(req.body?.shippingAddress);
  const paymentMethod = readString(req.body?.paymentMethod);
  const shippingMethod = parseShippingMethod(req.body?.shippingMethod);

  if (!paymentMethod || paymentMethod.length > 60) {
    throw new ApiError(400, 'paymentMethod is required.');
  }

  if (items.length > 50) {
    throw new ApiError(400, 'Too many distinct items in a single order.');
  }

  const productIds = [...new Set(items.map((item) => item.productId))];
  const products = await Product.find({
    _id: { $in: productIds },
    isActive: true,
  });

  if (products.length !== productIds.length) {
    throw new ApiError(400, 'One or more products are unavailable.');
  }

  const productById = new Map(products.map((product) => [String(product._id), product]));
  const requestedQuantity = new Map<string, number>();

  for (const item of items) {
    const product = productById.get(item.productId);
    if (!product) {
      throw new ApiError(400, 'One or more products are unavailable.');
    }

    if (product.sizes.length > 0 && !product.sizes.includes(item.size)) {
      throw new ApiError(400, `Size ${item.size} is not available for ${product.name}.`);
    }

    requestedQuantity.set(
      item.productId,
      (requestedQuantity.get(item.productId) ?? 0) + item.quantity
    );
  }

  for (const [productId, quantity] of requestedQuantity) {
    const product = productById.get(productId);
    if (!product) continue;
    if (product.stock < quantity) {
      throw new ApiError(409, `Insufficient stock for ${product.name}.`);
    }
  }

  const subtotal = roundMoney(
    items.reduce((sum, item) => {
      const product = productById.get(item.productId);
      return sum + (product?.price ?? 0) * item.quantity;
    }, 0)
  );

  const shipping = SHIPPING_METHODS[shippingMethod];
  const shippingFee =
    shipping.freeShippingEligible && subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : shipping.fee;

  const totalAmount = roundMoney(subtotal + shippingFee);
  const orderItems: IOrderItem[] = items.map((item) => {
    const product = productById.get(item.productId) as IProduct;
    return {
      product: product._id,
      name: product.name,
      image: product.image,
      size: item.size,
      quantity: item.quantity,
      price: product.price,
    };
  });

  const decremented: Array<{
    productId: Types.ObjectId;
    quantity: number;
    previousStock: number;
    newStock: number;
  }> = [];

  let order: InstanceType<typeof Order> | null = null;
  let payment: InstanceType<typeof Payment> | null = null;

  try {
    for (const [productId, quantity] of requestedQuantity) {
      const updated = await Product.findOneAndUpdate(
        { _id: productId, isActive: true, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { returnDocument: 'after' }
      );

      if (!updated) {
        const product = productById.get(productId);
        throw new ApiError(409, `Insufficient stock for ${product?.name ?? 'a product'}.`);
      }

      decremented.push({
        productId: updated._id,
        quantity,
        previousStock: updated.stock + quantity,
        newStock: updated.stock,
      });
    }

    let orderNumber = generateOrderNumber();
    while (await Order.exists({ orderNumber })) {
      orderNumber = generateOrderNumber();
    }

    order = await Order.create({
      orderNumber,
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      shippingMethod,
      subtotal,
      shippingFee,
      totalAmount,
      status: 'Pending',
    });

    payment = await Payment.create({
      order: order._id,
      user: req.user._id,
      method: paymentMethod,
      amount: totalAmount,
      status: 'Unpaid',
    });

    await InventoryMovement.insertMany(
      decremented.map((entry) => ({
        product: entry.productId,
        type: 'out',
        quantityChange: -entry.quantity,
        previousStock: entry.previousStock,
        newStock: entry.newStock,
        reason: `Sold via order ${orderNumber}`,
        referenceOrder: order?._id ?? null,
        createdBy: req.user?._id ?? null,
      }))
    );

    const populatedOrder = await Order.findById(order._id)
      .populate('items.product', 'name slug image price')
      .populate('user', 'name email');

    res.status(201).json({
      success: true,
      data: { order: populatedOrder, payment },
    });
  } catch (error) {
    if (order) {
      await InventoryMovement.deleteMany({ referenceOrder: order._id }).catch(() => undefined);
      await Payment.deleteMany({ order: order._id }).catch(() => undefined);
      await Order.deleteOne({ _id: order._id }).catch(() => undefined);
    } else if (payment) {
      await Payment.deleteOne({ _id: payment._id }).catch(() => undefined);
    }

    if (decremented.length > 0) {
      await Product.bulkWrite(
        decremented.map((entry) => ({
          updateOne: {
            filter: { _id: entry.productId },
            update: { $inc: { stock: entry.quantity } },
          },
        }))
      ).catch(() => undefined);
    }

    throw error;
  }
});

export const listMyOrders = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new ApiError(401, 'Not authorized.');
  }

  const pagination = getPagination(req.query, 20);
  const filter: QueryFilter<IOrder> = { user: req.user._id };

  const status = firstString(req.query.status)?.trim();
  if (status) {
    if (!ORDER_STATUSES.includes(status as OrderStatus)) {
      throw new ApiError(400, 'Invalid order status filter.');
    }
    filter.status = status as OrderStatus;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('items.product', 'name slug image price')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: orders,
    meta: buildPageMeta(pagination, total),
  });
});
