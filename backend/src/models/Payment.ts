import { model, Schema, type Document, type Model, type Types } from 'mongoose';
import { PAYMENT_STATUSES, type PaymentStatus } from '../constants';
import { applyJsonOptions } from './shared';

export interface IPayment extends Document {
  order: Types.ObjectId;
  user: Types.ObjectId;
  method: string;
  amount: number;
  status: PaymentStatus;
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    method: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    status: { type: String, enum: PAYMENT_STATUSES, default: 'Unpaid', index: true },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

applyJsonOptions(paymentSchema);

export const Payment: Model<IPayment> = model<IPayment>('Payment', paymentSchema);
