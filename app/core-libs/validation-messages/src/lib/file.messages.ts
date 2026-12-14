import { FILE_CONFIG } from '@org/validation-config';

export const FILE_MESSAGES = {
  NOT_FOUND: 'Файл не найден',
  EMPTY: 'Файл не передан',
  INVALID_MIME_TYPE: 'Недопустимый тип файла',
  INVALID_SIZE: `Размер файла должен быть от 1 до ${FILE_CONFIG.MAX_FILE_SIZE_BYTES} байт`,
  INVALID_STORAGE_DRIVER: 'Недопустимый драйвер хранилища',
  STORAGE_NOT_CONFIGURED: 'Хранилище не настроено',
  STORAGE_INVALID_KEY: 'Некорректный ключ файла',
  UPLOAD_FAILED: 'Не удалось загрузить файл',
  DELETE_FAILED: 'Не удалось удалить файл',
} as const;
