import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getApiErrorMessage } from '../http';
import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../notification.api';
import { useNotificationStore } from './notification.store';
import { useUiStore } from './ui.store';

vi.mock('../notification.api', () => ({
  getNotifications: vi.fn(),
  getUnreadNotificationCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  deleteNotification: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedList = vi.mocked(getNotifications);
const mockedCount = vi.mocked(getUnreadNotificationCount);
const mockedRead = vi.mocked(markNotificationRead);
const mockedReadAll = vi.mocked(markAllNotificationsRead);
const mockedDelete = vi.mocked(deleteNotification);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const pagination = {
  page: 1,
  limit: 20,
  total: 2,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const notifications = [
  {
    id: 'n-1',
    type: 'SYSTEM',
    typeLabel: 'Система',
    title: 'Добро пожаловать',
    message: 'Рады видеть',
    link: null,
    isRead: false,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'n-2',
    type: 'PAYMENT',
    typeLabel: 'Покупки',
    title: 'Покупка',
    message: 'Начислено',
    link: '/shop',
    isRead: true,
    createdAt: '2026-12-14T11:00:00.000Z',
  },
] as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue({
    notifications,
    pagination,
    unreadCount: 1,
  } as never);
  mockedCount.mockResolvedValue(3);
  mockedRead.mockResolvedValue(notifications[0]);
  mockedReadAll.mockResolvedValue(undefined);
  mockedDelete.mockResolvedValue(undefined);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('notification store', () => {
  it('loads notifications, pagination and unread count', async () => {
    const store = useNotificationStore();

    await store.load();

    expect(store.items).toEqual(notifications);
    expect(store.pagination).toEqual(pagination);
    expect(store.unreadCount).toBe(1);
    expect(store.loading).toBe(false);
    expect(mockedList).toHaveBeenCalledWith({ page: 1, limit: 20 });
  });

  it('refreshes the unread counter and ignores counter failures', async () => {
    const store = useNotificationStore();

    await store.refreshCount();

    expect(store.unreadCount).toBe(3);

    mockedCount.mockRejectedValue(new Error('offline'));

    await store.refreshCount();

    expect(store.unreadCount).toBe(3);
  });

  it('marks a single notification as read', async () => {
    const store = useNotificationStore();

    store.items = notifications;
    store.unreadCount = 2;

    await expect(store.markRead('n-1')).resolves.toBe(true);

    expect(store.items[0]?.isRead).toBe(true);
    expect(store.unreadCount).toBe(1);
    expect(mockedRead).toHaveBeenCalledWith('n-1');
  });

  it('marks all notifications as read', async () => {
    const store = useNotificationStore();

    store.items = notifications;
    store.unreadCount = 1;

    await expect(store.markAllRead()).resolves.toBe(true);

    expect(store.unreadCount).toBe(0);
    expect(store.items.every((item) => item.isRead)).toBe(true);
    expect(mockedReadAll).toHaveBeenCalled();
    expect(useUiStore().alerts.at(-1)?.message).toContain('прочитаны');
  });

  it('removes a notification and adjusts the unread count', async () => {
    const store = useNotificationStore();

    store.items = notifications;
    store.unreadCount = 1;

    await expect(store.remove('n-1')).resolves.toBe(true);

    expect(store.items).toHaveLength(1);
    expect(store.unreadCount).toBe(0);
    expect(mockedDelete).toHaveBeenCalledWith('n-1');
  });

  it('changes the page and unread filter then reloads', async () => {
    const store = useNotificationStore();

    store.setPage(2);
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 2,
        limit: 20,
      }),
    );

    store.setUnreadOnly(true);
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 1,
        limit: 20,
        unreadOnly: true,
      }),
    );
  });

  it('reports failures and resets', async () => {
    mockedList.mockRejectedValue(new Error('offline'));

    const store = useNotificationStore();

    await store.load();

    expect(mockedErrorMessage).toHaveBeenCalled();
    expect(store.loading).toBe(false);

    store.items = notifications;
    store.unreadCount = 5;
    store.reset();

    expect(store.items).toEqual([]);
    expect(store.unreadCount).toBe(0);
  });

  it('returns false when an action fails', async () => {
    mockedRead.mockRejectedValue(new Error('offline'));

    const store = useNotificationStore();

    await expect(store.markRead('n-1')).resolves.toBe(false);
    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');
  });
});
