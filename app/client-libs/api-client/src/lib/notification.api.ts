import { NOTIFICATION_ROUTES } from '@org/types';

import { request } from './http';

import type { PaginationInput, Serialized } from './types';
import type {
  NotificationEntity,
  PaginatedNotificationsOutput,
} from '@org/types';

export type NotificationView = Serialized<NotificationEntity>;
export type PaginatedNotifications = Serialized<PaginatedNotificationsOutput>;

export interface NotificationQuery extends PaginationInput {
  unreadOnly?: boolean;
}

export async function getNotifications(
  query: NotificationQuery = {},
): Promise<PaginatedNotifications> {
  return await request<PaginatedNotifications>(`/${NOTIFICATION_ROUTES.BASE}`, {
    method: 'QUERY',
    body: query,
  });
}

export async function getUnreadNotificationCount(): Promise<number> {
  const result = await request<{ unreadCount: number }>(
    `/${NOTIFICATION_ROUTES.BASE}/${NOTIFICATION_ROUTES.UNREAD_COUNT}`,
  );

  return result.unreadCount;
}

export async function markNotificationRead(
  id: string,
): Promise<NotificationView> {
  return await request<NotificationView>(
    `/${NOTIFICATION_ROUTES.BASE}/${id}/read`,
    { method: 'PATCH' },
  );
}

export async function markAllNotificationsRead(): Promise<void> {
  await request<void>(
    `/${NOTIFICATION_ROUTES.BASE}/${NOTIFICATION_ROUTES.READ_ALL}`,
    { method: 'PATCH' },
  );
}

export async function deleteNotification(id: string): Promise<void> {
  await request<void>(`/${NOTIFICATION_ROUTES.BASE}/${id}`, {
    method: 'DELETE',
  });
}
