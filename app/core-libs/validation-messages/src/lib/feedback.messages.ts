import { FEEDBACK_CATEGORY_OPTIONS, FEEDBACK_STATUS_OPTIONS } from '@org/types';
import { FEEDBACK_CONFIG } from '@org/validation-config';

export const FEEDBACK_MESSAGES = {
  NOT_FOUND: 'Обращение не найдено',
  MESSAGE_VALIDATION: {
    NOT_EMPTY: 'Текст обращения не должен быть пустым',
    TYPE: 'Текст обращения должен быть строкой',
    LENGTH: `Текст обращения должен содержать от ${FEEDBACK_CONFIG.MESSAGE_MIN_LENGTH} до ${FEEDBACK_CONFIG.MESSAGE_MAX_LENGTH} символов`,
  },
  CATEGORY_VALIDATION: {
    NOT_EMPTY: 'Категория обращения не должна быть пустой',
    INVALID: `Недопустимая категория обращения. Доступные варианты: ${FEEDBACK_CATEGORY_OPTIONS}`,
  },
  STATUS_VALIDATION: {
    INVALID: `Недопустимый статус обращения. Доступные варианты: ${FEEDBACK_STATUS_OPTIONS}`,
  },
  ADMIN_COMMENT_VALIDATION: {
    TYPE: 'Комментарий администратора должен быть строкой',
    MAX: `Комментарий администратора должен содержать не более ${FEEDBACK_CONFIG.ADMIN_COMMENT_MAX_LENGTH} символов`,
  },
} as const;
