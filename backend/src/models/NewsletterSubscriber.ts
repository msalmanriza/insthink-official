import { model, Schema, type Document, type Model } from 'mongoose';
import { applyJsonOptions } from './shared';

export interface INewsletterSubscriber extends Document {
  email: string;
  createdAt: Date;
  updatedAt: Date;
}

const newsletterSubscriberSchema = new Schema<INewsletterSubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
  },
  { timestamps: true }
);

applyJsonOptions(newsletterSubscriberSchema);

export const NewsletterSubscriber: Model<INewsletterSubscriber> = model<INewsletterSubscriber>(
  'NewsletterSubscriber',
  newsletterSubscriberSchema
);
