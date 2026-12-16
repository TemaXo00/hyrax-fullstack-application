import { NOTIFICATION_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request } from './http';
import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from './notification.api';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue({} as never);
});

describe('notification api', () => {
  it('queries notifications with pagination and unread filter', async () => {
    await getNotifications({ page: 2, limit: 20, unreadOnly: true });

    expect(mockedRequest).toHaveBeenCalledWith(`/${NOTIFICATION_ROUTES.BASE}`, {
      method: 'QUERY',
      body: { page: 2, limit: 20, unreadOnly: true },
    });
  });

  it('reads the unread counter', async () => {
    mockedRequest.mockResolvedValue({ unreadCount: 4 } as never);

    await expect(getUnreadNotificationCount()).resolves.toBe(4);
    expect(mockedRequest).toHaveBeenCalledWith(
      `/${NOTIFICATION_ROUTES.BASE}/${NOTIFICATION_ROUTES.UNREAD_COUNT}`,
    );
  });

  it('marks one notification or all notifications as read', async () => {
    await markNotificationRead('n-1');
    await markAllNotificationsRead();

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${NOTIFICATION_ROUTES.BASE}/n-1/read`,
      { method: 'PATCH' },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${NOTIFICATION_ROUTES.BASE}/${NOTIFICATION_ROUTES.READ_ALL}`,
      { method: 'PATCH' },
    );
  });

  it('deletes a notification', async () => {
    await deleteNotification('n-1');

    expect(mockedRequest).toHaveBeenCalledWith(
      `/${NOTIFICATION_ROUTES.BASE}/n-1`,
      { method: 'DELETE' },
    );
  });
});
