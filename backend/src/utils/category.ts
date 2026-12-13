import mongoose from 'mongoose';
import { Category, type ICategory } from '../models/Category';
import { escapeRegex, slugify } from './slugify';

export const findCategoryByIdentifier = async (
  identifier: string
): Promise<ICategory | null> => {
  const value = identifier.trim();
  if (!value) return null;

  if (mongoose.isValidObjectId(value)) {
    const byId = await Category.findById(value);
    if (byId) return byId;
  }

  return Category.findOne({
    $or: [{ slug: slugify(value) }, { name: new RegExp(`^${escapeRegex(value)}$`, 'i') }],
  });
};
