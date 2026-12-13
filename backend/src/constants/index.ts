export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  'Pending',
  'Paid',
  'Processing',
  'Shipped',
  'Delivered',
  'Refunded',
  'Cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TERMINAL_ORDER_STATUSES: readonly OrderStatus[] = ['Cancelled', 'Refunded'];

export const PAYMENT_STATUSES = ['Unpaid', 'Paid', 'Refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const INVENTORY_MOVEMENT_TYPES = ['in', 'out', 'adjustment'] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export const FREE_SHIPPING_THRESHOLD = 50;
export const DEFAULT_SHIPPING_FEE = 5;
export const LOW_STOCK_THRESHOLD = 10;

/**
 * Server-side shipping catalogue. Fees are never accepted from the client;
 * checkout only sends the method label and the total is recalculated here.
 */
export const SHIPPING_METHODS = {
  'Standard Shipping': { fee: DEFAULT_SHIPPING_FEE, freeShippingEligible: true },
  'Express Shipping': { fee: 12, freeShippingEligible: false },
  'Store Pickup': { fee: 0, freeShippingEligible: false },
} as const;
export type ShippingMethod = keyof typeof SHIPPING_METHODS;
