import type {
  PaginationInput,
  PaginationMeta,
} from '../shared/pagination.types.js';

export const NOTIFICATION_TYPES = [
  'SYSTEM',
  'FEEDBACK',
  'PAYMENT',
  'REWARD',
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  SYSTEM: 'Система',
  FEEDBACK: 'Обращения',
  PAYMENT: 'Покупки',
  REWARD: 'Награды',
};

export const getNotificationTypeLabel = (type: NotificationType): string =>
  NOTIFICATION_TYPE_LABELS[type];

export interface NotificationEntity {
  id: string;
  type: NotificationType;
  typeLabel: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
}

export interface NotificationQueryInput extends PaginationInput {
  unreadOnly?: boolean;
}

export interface PaginatedNotificationsOutput {
  pagination: PaginationMeta;
  notifications: NotificationEntity[];
  unreadCount: number;
}

export interface CreateNotificationInput {
  type?: NotificationType;
  title: string;
  message: string;
  link?: string | null;
}
