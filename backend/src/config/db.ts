import mongoose from 'mongoose';
import { env } from './env';

export const connectDB = async (uri: string = env.MONGODB_URI): Promise<void> => {
  mongoose.set('strictQuery', true);

  mongoose.connection.on('error', (error) => {
    console.error('[mongo] connection error:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[mongo] disconnected');
  });

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
  });

  const { host, name } = mongoose.connection;
  console.log(`[mongo] connected to ${host}/${name}`);
};

export const disconnectDB = async (): Promise<void> => {
  await mongoose.disconnect();
};
