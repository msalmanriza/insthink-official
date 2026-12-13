import type { Request, Response } from 'express';
import mongoose, { type QueryFilter } from 'mongoose';
import { TERMINAL_ORDER_STATUSES } from '../constants';
import { InventoryMovement } from '../models/InventoryMovement';
import { Order, type IOrder } from '../models/Order';
import { Payment } from '../models/Payment';
import { User, type IUser } from '../models/User';
import { restockOrderItems } from '../services/inventoryService';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPageMeta, firstString, getPagination } from '../utils/pagination';
import { parseBoolean } from '../utils/parse';
import { readString, serializeUser } from '../utils/serializers';
import { escapeRegex } from '../utils/slugify';

interface OrderSummary {
  _id: mongoose.Types.ObjectId;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: Date | null;
}

const findCustomer = async (id: string): Promise<IUser> => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid customer id.');
  }

  const customer = await User.findOne({ _id: id, role: 'user' });
  if (!customer) {
    throw new ApiError(404, 'Customer not found.');
  }
  return customer;
};

export const listCustomers = asyncHandler(async (req: Request, res: Response) => {
  const pagination = getPagination(req.query, 20);
  const filter: QueryFilter<IUser> = { role: 'user' };

  const search = firstString(req.query.q)?.trim();
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const status = firstString(req.query.status)?.toLowerCase();
  if (status === 'active') filter.isActive = true;
  if (status === 'inactive') filter.isActive = false;

  const [customers, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.limit),
    User.countDocuments(filter),
  ]);

  const customerIds = customers.map((customer) => customer._id);
  const summaries = await Order.aggregate<OrderSummary>([
    { $match: { user: { $in: customerIds } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: {
          $sum: {
            $cond: [
              { $in: ['$status', ['Cancelled', 'Refunded']] },
              0,
              '$totalAmount',
            ],
          },
        },
        lastOrderAt: { $max: '$createdAt' },
      },
    },
  ]);

  const summaryByUser = new Map(summaries.map((item) => [String(item._id), item]));

  const data = customers.map((customer) => {
    const summary = summaryByUser.get(String(customer._id));
    return {
      ...serializeUser(customer),
      orderCount: summary?.orderCount ?? 0,
      totalSpent: summary?.totalSpent ?? 0,
      lastOrderAt: summary?.lastOrderAt ?? null,
    };
  });

  res.json({
    success: true,
    data,
    meta: buildPageMeta(pagination, total),
  });
});

export const createCustomer = asyncHandler(async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const name = readString(body.name);
  const email = readString(body.email).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email and password are required.');
  }

  if (password.length < 6 || password.length > 128) {
    throw new ApiError(400, 'Password must be between 6 and 128 characters long.');
  }
  if (name.length > 120) {
    throw new ApiError(400, 'Customer name is too long.');
  }
  if (readString(body.phone).length > 40 || readString(body.address).length > 300) {
    throw new ApiError(400, 'One or more profile fields are too long.');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const customer = await User.create({
    name,
    email,
    password,
    role: 'user',
    phone: readString(body.phone),
    address: readString(body.address),
    isActive:
      body.isActive === undefined ? true : parseBoolean(body.isActive, 'isActive'),
  });

  res.status(201).json({
    success: true,
    data: {
      ...serializeUser(customer),
      orderCount: 0,
      totalSpent: 0,
      lastOrderAt: null,
    },
  });
});

export const updateCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await findCustomer(req.params.id);
  const body = (req.body ?? {}) as Record<string, unknown>;

  if (body.name !== undefined) {
    const name = readString(body.name);
    if (!name) throw new ApiError(400, 'Customer name cannot be empty.');
    customer.name = name;
  }

  if (body.email !== undefined) {
    const email = readString(body.email).toLowerCase();
    if (!email) throw new ApiError(400, 'Customer email cannot be empty.');
    customer.email = email;
  }

  if (body.phone !== undefined) {
    customer.phone = readString(body.phone);
  }

  if (body.address !== undefined) {
    customer.address = readString(body.address);
  }

  if (body.isActive !== undefined) {
    customer.isActive = parseBoolean(body.isActive, 'isActive');
  }

  await customer.save();

  res.json({ success: true, data: serializeUser(customer) });
});

export const deleteCustomer = asyncHandler(async (req: Request, res: Response) => {
  const customer = await findCustomer(req.params.id);
  const adminId = req.user?._id;

  const orders = await Order.find({ user: customer._id });
  const orderIds = orders.map((order) => order._id);

  for (const order of orders) {
    if (!TERMINAL_ORDER_STATUSES.includes(order.status)) {
      await restockOrderItems(
        order,
        `Customer ${customer.email} deleted`,
        adminId
      );
    }
  }

  if (orderIds.length > 0) {
    await InventoryMovement.updateMany(
      { referenceOrder: { $in: orderIds } },
      { $unset: { referenceOrder: 1 } }
    );
  }

  await Payment.deleteMany({
    $or: [
      { user: customer._id },
      ...(orderIds.length > 0 ? [{ order: { $in: orderIds } }] : []),
    ],
  });
  await Order.deleteMany({ user: customer._id });
  await InventoryMovement.updateMany(
    { createdBy: customer._id },
    { $unset: { createdBy: 1 } }
  );
  await customer.deleteOne();

  res.json({ success: true, data: { id: String(customer._id) } });
});
