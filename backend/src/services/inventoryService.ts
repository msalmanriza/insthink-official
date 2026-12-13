import type { Types } from 'mongoose';
import { InventoryMovement } from '../models/InventoryMovement';
import type { IOrder } from '../models/Order';
import { Product } from '../models/Product';
import { ApiError } from '../utils/ApiError';

type OrderWithItems = Pick<IOrder, 'orderNumber' | 'items'> & { _id: unknown };
type UserId = Types.ObjectId | undefined;

const aggregateItems = (order: OrderWithItems): Map<string, number> => {
  const quantities = new Map<string, number>();

  for (const item of order.items) {
    const id = String(item.product);
    quantities.set(id, (quantities.get(id) ?? 0) + item.quantity);
  }

  return quantities;
};

export const restockOrderItems = async (
  order: OrderWithItems,
  reason: string,
  createdBy?: UserId
): Promise<void> => {
  const movements = [];

  for (const item of order.items) {
    const updated = await Product.findByIdAndUpdate(
      item.product,
      { $inc: { stock: item.quantity } },
      { returnDocument: 'after' }
    );

    if (!updated) continue;

    movements.push({
      product: updated._id,
      type: 'in' as const,
      quantityChange: item.quantity,
      previousStock: updated.stock - item.quantity,
      newStock: updated.stock,
      reason,
      referenceOrder: order._id,
      createdBy: createdBy ?? null,
    });
  }

  if (movements.length > 0) {
    await InventoryMovement.insertMany(movements);
  }
};

export const deductOrderItems = async (
  order: OrderWithItems,
  reason: string,
  createdBy?: UserId
): Promise<void> => {
  const quantities = aggregateItems(order);
  const applied: Array<{ productId: Types.ObjectId; quantity: number }> = [];
  const movements = [];

  try {
    for (const [productId, quantity] of quantities) {
      const updated = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { returnDocument: 'after' }
      );

      if (!updated) {
        throw new ApiError(
          409,
          `Insufficient stock to restore order ${order.orderNumber}.`
        );
      }

      applied.push({ productId: updated._id, quantity });
      movements.push({
        product: updated._id,
        type: 'out' as const,
        quantityChange: -quantity,
        previousStock: updated.stock + quantity,
        newStock: updated.stock,
        reason,
        referenceOrder: order._id,
        createdBy: createdBy ?? null,
      });
    }

    if (movements.length > 0) {
      await InventoryMovement.insertMany(movements);
    }
  } catch (error) {
    if (applied.length > 0) {
      await Product.bulkWrite(
        applied.map((entry) => ({
          updateOne: {
            filter: { _id: entry.productId },
            update: { $inc: { stock: entry.quantity } },
          },
        }))
      );
    }
    throw error;
  }
};
