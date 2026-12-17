export const FEEDBACK_ROUTES = {
  BASE: 'feedback',
  CREATE: '',
  MY: 'my',
} as const;

export const FEEDBACK_ADMIN_ROUTES = {
  BASE: 'admin/feedback',
  LIST: '',
  ITEM: ':id',
} as const;
