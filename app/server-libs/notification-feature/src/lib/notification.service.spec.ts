import { NotFoundException } from '@nestjs/common';

import {
  NOTIFICATION_MESSAGES,
  NotificationService,
} from './notification.service';

import type { DatabaseService } from '@org/database';

const NOW = new Date('2026-12-14T10:00:00.000Z');
const USER_ID = 'user-1';

interface NotificationRecord {
  id: string;
  userId: string;
  type: 'SYSTEM' | 'FEEDBACK' | 'PAYMENT' | 'REWARD';
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: Date;
}

function buildNotification(
  overrides: Partial<NotificationRecord> = {},
): NotificationRecord {
  return {
    id: 'notification-1',
    userId: USER_ID,
    type: 'SYSTEM',
    title: 'Добро пожаловать',
    message: 'Рады видеть вас в игре',
    link: null,
    isRead: false,
    createdAt: NOW,
    ...overrides,
  };
}

function setup(): {
  service: NotificationService;
  db: {
    notification: {
      count: jest.Mock;
      findMany: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      createMany: jest.Mock;
      update: jest.Mock;
      updateMany: jest.Mock;
      delete: jest.Mock;
    };
  };
} {
  const db = {
    notification: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
    },
  };
  const service = new NotificationService(db as unknown as DatabaseService);

  return { service, db };
}

describe('NotificationService', () => {
  it('lists notifications with pagination and the unread counter', async () => {
    const { service, db } = setup();

    db.notification.count.mockResolvedValueOnce(1).mockResolvedValueOnce(3);
    db.notification.findMany.mockResolvedValue([
      buildNotification({ type: 'PAYMENT', link: '/shop' }),
    ]);

    const result = await service.list(USER_ID, { page: 2, limit: 5 });

    expect(db.notification.findMany).toHaveBeenCalledWith({
      where: { userId: USER_ID },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: 5,
      take: 5,
    });
    expect(db.notification.count).toHaveBeenNthCalledWith(2, {
      where: { userId: USER_ID, isRead: false },
    });
    expect(result.unreadCount).toBe(3);
    expect(result.pagination).toMatchObject({ page: 2, limit: 5, total: 1 });
    expect(result.notifications[0]).toMatchObject({
      type: 'PAYMENT',
      typeLabel: 'Покупки',
    });
  });

  it('filters unread notifications and searches by text', async () => {
    const { service, db } = setup();

    db.notification.count.mockResolvedValue(0);
    db.notification.findMany.mockResolvedValue([]);

    await service.list(USER_ID, {
      page: 1,
      limit: 10,
      unreadOnly: true,
      search: 'монет',
    });

    expect(db.notification.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          userId: USER_ID,
          isRead: false,
          OR: [
            { title: { contains: 'монет', mode: 'insensitive' } },
            { message: { contains: 'монет', mode: 'insensitive' } },
          ],
        },
      }),
    );
  });

  it('returns the unread count', async () => {
    const { service, db } = setup();

    db.notification.count.mockResolvedValue(4);

    await expect(service.getUnreadCount(USER_ID)).resolves.toBe(4);
    expect(db.notification.count).toHaveBeenCalledWith({
      where: { userId: USER_ID, isRead: false },
    });
  });

  it('marks a notification as read', async () => {
    const { service, db } = setup();

    db.notification.findFirst.mockResolvedValue({ id: 'notification-1' });
    db.notification.update.mockResolvedValue(
      buildNotification({ isRead: true }),
    );

    const result = await service.markRead(USER_ID, 'notification-1');

    expect(db.notification.update).toHaveBeenCalledWith({
      where: { id: 'notification-1' },
      data: { isRead: true },
    });
    expect(result.isRead).toBe(true);
  });

  it('rejects reading a notification of another user', async () => {
    const { service, db } = setup();

    db.notification.findFirst.mockResolvedValue(null);

    await expect(service.markRead(USER_ID, 'notification-1')).rejects.toThrow(
      new NotFoundException(NOTIFICATION_MESSAGES.NOT_FOUND),
    );
    expect(db.notification.update).not.toHaveBeenCalled();
  });

  it('marks every unread notification as read', async () => {
    const { service, db } = setup();

    db.notification.updateMany.mockResolvedValue({ count: 2 });

    await service.markAllRead(USER_ID);

    expect(db.notification.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, isRead: false },
      data: { isRead: true },
    });
  });

  it('removes an owned notification', async () => {
    const { service, db } = setup();

    db.notification.findFirst.mockResolvedValue({ id: 'notification-1' });
    db.notification.delete.mockResolvedValue(buildNotification());

    await service.remove(USER_ID, 'notification-1');

    expect(db.notification.delete).toHaveBeenCalledWith({
      where: { id: 'notification-1' },
    });
  });

  it('rejects removing a missing notification', async () => {
    const { service, db } = setup();

    db.notification.findFirst.mockResolvedValue(null);

    await expect(service.remove(USER_ID, 'notification-1')).rejects.toThrow(
      NotFoundException,
    );
    expect(db.notification.delete).not.toHaveBeenCalled();
  });

  it('creates a notification with a default type and link', async () => {
    const { service, db } = setup();

    db.notification.create.mockResolvedValue(buildNotification());

    const result = await service.create(USER_ID, {
      title: 'Добро пожаловать',
      message: 'Рады видеть вас в игре',
    });

    expect(db.notification.create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        type: 'SYSTEM',
        title: 'Добро пожаловать',
        message: 'Рады видеть вас в игре',
        link: null,
      },
    });
    expect(result.typeLabel).toBe('Система');
  });

  it('creates many notifications for unique users only', async () => {
    const { service, db } = setup();

    db.notification.createMany.mockResolvedValue({ count: 2 });

    await service.createMany(['user-1', 'user-1', 'admin-1'], {
      type: 'FEEDBACK',
      title: 'Новое обращение',
      message: 'Обращение назначено на вас',
      link: '/admin/feedback',
    });

    expect(db.notification.createMany).toHaveBeenCalledWith({
      data: [
        {
          userId: 'user-1',
          type: 'FEEDBACK',
          title: 'Новое обращение',
          message: 'Обращение назначено на вас',
          link: '/admin/feedback',
        },
        {
          userId: 'admin-1',
          type: 'FEEDBACK',
          title: 'Новое обращение',
          message: 'Обращение назначено на вас',
          link: '/admin/feedback',
        },
      ],
    });
  });

  it('skips creating notifications for an empty user list', async () => {
    const { service, db } = setup();

    await service.createMany([], {
      title: 'Пусто',
      message: 'Никого нет',
    });

    expect(db.notification.createMany).not.toHaveBeenCalled();
  });
});
