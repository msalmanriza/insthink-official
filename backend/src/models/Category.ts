import { model, Schema, type Document, type Model } from 'mongoose';
import { applyJsonOptions } from './shared';

export interface ICategory extends Document {
  name: string;
  slug: string;
  description: string;
  image: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120, unique: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    description: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

applyJsonOptions(categorySchema);

export const Category: Model<ICategory> = model<ICategory>('Category', categorySchema);
