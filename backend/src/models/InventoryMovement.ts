import { model, Schema, type Document, type Model, type Types } from 'mongoose';
import { INVENTORY_MOVEMENT_TYPES, type InventoryMovementType } from '../constants';
import { applyJsonOptions } from './shared';

export interface IInventoryMovement extends Document {
  product: Types.ObjectId;
  type: InventoryMovementType;
  quantityChange: number;
  previousStock: number;
  newStock: number;
  reason: string;
  referenceOrder: Types.ObjectId | null;
  createdBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const inventoryMovementSchema = new Schema<IInventoryMovement>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
    type: { type: String, enum: INVENTORY_MOVEMENT_TYPES, required: true, index: true },
    quantityChange: {
      type: Number,
      required: true,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: 'Quantity change must be an integer',
      },
    },
    previousStock: { type: Number, required: true, min: 0 },
    newStock: { type: Number, required: true, min: 0 },
    reason: { type: String, default: '', trim: true },
    referenceOrder: { type: Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

inventoryMovementSchema.index({ product: 1, createdAt: -1 });
inventoryMovementSchema.index({ type: 1, createdAt: -1 });

applyJsonOptions(inventoryMovementSchema);

export const InventoryMovement: Model<IInventoryMovement> = model<IInventoryMovement>(
  'InventoryMovement',
  inventoryMovementSchema
);
