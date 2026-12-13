import { ApiError } from './ApiError';

export const parseNumber = (value: unknown, field: string): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new ApiError(400, `${field} must be a valid number.`);
  }
  return parsed;
};

export const parseInteger = (value: unknown, field: string): number => {
  const parsed = parseNumber(value, field);
  if (!Number.isInteger(parsed)) {
    throw new ApiError(400, `${field} must be an integer.`);
  }
  return parsed;
};

export const parseNonNegativeNumber = (value: unknown, field: string): number => {
  const parsed = parseNumber(value, field);
  if (parsed < 0) {
    throw new ApiError(400, `${field} cannot be negative.`);
  }
  return parsed;
};

export const parseNonNegativeInteger = (value: unknown, field: string): number => {
  const parsed = parseInteger(value, field);
  if (parsed < 0) {
    throw new ApiError(400, `${field} cannot be negative.`);
  }
  return parsed;
};

export const parseBoolean = (value: unknown, field: string): boolean => {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === '1') return true;
  if (value === 'false' || value === '0') return false;
  throw new ApiError(400, `${field} must be a boolean.`);
};

export const parseStringArray = (value: unknown, field: string): string[] => {
  if (!Array.isArray(value)) {
    throw new ApiError(400, `${field} must be an array of strings.`);
  }

  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(Boolean);
};
