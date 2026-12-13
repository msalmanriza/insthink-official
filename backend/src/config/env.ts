import dotenv from 'dotenv';

dotenv.config();

const readRequired = (key: string): string => {
  const value = process.env[key]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
};

const readNumber = (key: string, fallback: number): number => {
  const raw = process.env[key]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) {
    throw new Error(`Environment variable ${key} must be a number`);
  }
  return value;
};

const JWT_SECRET = readRequired('JWT_SECRET');

if (process.env.NODE_ENV?.trim() === 'production' && JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters long in production.');
}

export const env = {
  NODE_ENV: process.env.NODE_ENV?.trim() || 'development',
  PORT: readNumber('PORT', 5000),
  MONGODB_URI: readRequired('MONGODB_URI'),
  JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN?.trim() || '7d',
  CORS_ORIGIN: process.env.CORS_ORIGIN?.trim() || 'http://localhost:5173',
  TRUST_PROXY: readNumber('TRUST_PROXY', 0),
  BCRYPT_ROUNDS: readNumber('BCRYPT_ROUNDS', 10),
  ADMIN_NAME: process.env.ADMIN_NAME?.trim() || 'Insthink Admin',
  ADMIN_EMAIL: process.env.ADMIN_EMAIL?.trim().toLowerCase() || 'admin@insthink.com',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'Admin123!',
  DEMO_CUSTOMER_NAME: process.env.DEMO_CUSTOMER_NAME?.trim() || 'Jordan Lee',
  DEMO_CUSTOMER_EMAIL: process.env.DEMO_CUSTOMER_EMAIL?.trim().toLowerCase() || 'customer@insthink.com',
  DEMO_CUSTOMER_PASSWORD: process.env.DEMO_CUSTOMER_PASSWORD || 'Customer123!',
};

export const isProduction = env.NODE_ENV === 'production';
