export const FILE_ROUTES = {
  BASE: 'files',
  ITEM: ':id',
  CONTENT: ':id/content',
} as const;

export const FILE_ADMIN_ROUTES = {
  BASE: 'admin/files',
  UPLOAD: '',
  ITEM: ':id',
} as const;
