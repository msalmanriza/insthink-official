import type { Schema } from 'mongoose';

export const applyJsonOptions = <T>(schema: Schema<T>): void => {
  schema.set('toJSON', {
    virtuals: true,
    versionKey: false,
    transform: (_doc, ret: Record<string, unknown>) => {
      delete ret.password;
      return ret;
    },
  });
  schema.set('toObject', { virtuals: true, versionKey: false });
};
