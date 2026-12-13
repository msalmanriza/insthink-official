import type { Request, Response } from 'express';
import mongoose, { type QueryFilter, type Types } from 'mongoose';
import {
  ORDER_STATUSES,
  TERMINAL_ORDER_STATUSES,
  type OrderStatus,
  type PaymentStatus,
} from '../constants';
import { InventoryMovement } from '../models/InventoryMovement';
import { Order, type IOrder } from '../models/Order';
import { Payment } from '../models/Payment';
import {
  deductOrderItems,
  restockOrderItems,
} from '../services/inventoryService';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import { buildPageMeta, firstString, getPagination } from '../utils/pagination';
import { readString } from '../utils/serializers';
import { escapeRegex } from '../utils/slugify';

const findOrder = async (id: string) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid order id.');
  }

  const order = await Order.findById(id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  return order;
};

const syncPaymentStatus = async (orderId: Types.ObjectId, status: OrderStatus): Promise<void> => {
  let paymentStatus: PaymentStatus | null = null;

  if (['Paid', 'Processing', 'Shipped', 'Delivered'].includes(status)) {
    paymentStatus = 'Paid';
  } else if (status === 'Refunded') {
    paymentStatus = 'Refunded';
  }

  if (!paymentStatus) return;

  if (paymentStatus === 'Paid') {
    await Payment.updateMany(
      { order: orderId, status: { $ne: 'Paid' } },
      { $set: { status: 'Paid', paidAt: new Date() } }
    );
  } else {
    await Payment.updateMany({ order: orderId }, { $set: { status: 'Refunded' } });
  }
};

export const listAdminOrders = asyncHandler(async (req: Request, res: Response) => {
  const pagination = getPagination(req.query, 20);
  const filter: QueryFilter<IOrder> = {};

  const status = firstString(req.query.status)?.trim();
  if (status) {
    if (!ORDER_STATUSES.includes(status as OrderStatus)) {
      throw new ApiError(400, 'Invalid order status filter.');
    }
    filter.status = status as OrderStatus;
  }

  const search = firstString(req.query.q)?.trim();
  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'shippingAddress.fullName': regex },
      { 'shippingAddress.phone': regex },
    ];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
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

export const updateAdminOrderStatus = asyncHandler(
  async (req: Request, res: Response) => {
    const status = readString(req.body?.status) as OrderStatus;

    if (!ORDER_STATUSES.includes(status)) {
      throw new ApiError(400, 'Invalid order status.');
    }

    const order = await findOrder(req.params.id);
    const previousStatus = order.status;

    if (previousStatus === status) {
      res.json({ success: true, data: { order } });
      return;
    }

    const wasTerminal = TERMINAL_ORDER_STATUSES.includes(previousStatus);
    const willBeTerminal = TERMINAL_ORDER_STATUSES.includes(status);
    const adminId = req.user?._id;

    if (willBeTerminal && !wasTerminal) {
      await restockOrderItems(
        order,
        `Order ${order.orderNumber} marked ${status}`,
        adminId
      );
    } else if (!willBeTerminal && wasTerminal) {
      await deductOrderItems(
        order,
        `Order ${order.orderNumber} reopened as ${status}`,
        adminId
      );
    }

    try {
      order.status = status;
      await order.save();
    } catch (error) {
      if (willBeTerminal && !wasTerminal) {
        await deductOrderItems(
          order,
          `Rollback for order ${order.orderNumber}`,
          adminId
        ).catch(() => undefined);
      } else if (!willBeTerminal && wasTerminal) {
        await restockOrderItems(
          order,
          `Rollback for order ${order.orderNumber}`,
          adminId
        ).catch(() => undefined);
      }
      throw error;
    }

    await syncPaymentStatus(order._id, status);
    await order.populate('user', 'name email phone');
    await order.populate('items.product', 'name slug image price');

    res.json({ success: true, data: order });
  }
);

export const deleteAdminOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await findOrder(req.params.id);
  const adminId = req.user?._id;

  if (!TERMINAL_ORDER_STATUSES.includes(order.status)) {
    await restockOrderItems(
      order,
      `Order ${order.orderNumber} deleted`,
      adminId
    );
  }

  await Payment.deleteMany({ order: order._id });
  await InventoryMovement.updateMany(
    { referenceOrder: order._id },
    { $unset: { referenceOrder: 1 } }
  );
  await order.deleteOne();

  res.json({ success: true, data: { id: String(order._id) } });
});
