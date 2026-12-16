export const PAYMENT_SHOP_ROUTES = {
  BASE: 'shop/payments',
  LIST: '',
  BUY: ':id/buy',
} as const;

export const PAYMENT_ADMIN_ROUTES = {
  BASE: 'admin/shop/payments',
  LIST: '',
  ITEM: ':id',
} as const;
