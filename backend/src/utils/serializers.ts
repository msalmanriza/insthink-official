import type { IUser } from '../models/User';

export const serializeUser = (user: IUser) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
  phone: user.phone,
  address: user.address,
  isActive: user.isActive,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const readString = (value: unknown): string => {
  return typeof value === 'string' ? value.trim() : '';
};
