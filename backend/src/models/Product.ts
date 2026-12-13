import { model, Schema, type Document, type Model, type Types } from 'mongoose';
import { applyJsonOptions } from './shared';

export interface IProduct extends Document {
  name: string;
  slug: string;
  category: Types.ObjectId;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  stock: number;
  sizes: string[];
  description: string;
  image: string;
  rating: number;
  isFeatured: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true, trim: true, maxlength: 200, index: true },
    slug: { type: String, required: true, trim: true, lowercase: true, unique: true },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: { type: Number, default: null, min: 0 },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    stock: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: (value: number) => Number.isInteger(value),
        message: 'Stock must be an integer',
      },
    },
    sizes: { type: [String], default: [] },
    description: { type: String, default: '', trim: true },
    image: { type: String, default: '', trim: true },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    isFeatured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ price: 1 });

productSchema.pre('validate', function calculateDiscount() {
  const compareAtPrice = this.compareAtPrice;

  if (typeof compareAtPrice === 'number' && compareAtPrice > this.price) {
    this.discountPercent = Math.max(
      0,
      Math.min(100, Math.round((1 - this.price / compareAtPrice) * 100))
    );
  } else if (!this.isModified('discountPercent')) {
    this.discountPercent = 0;
  }
});

applyJsonOptions(productSchema);

export const Product: Model<IProduct> = model<IProduct>('Product', productSchema);
