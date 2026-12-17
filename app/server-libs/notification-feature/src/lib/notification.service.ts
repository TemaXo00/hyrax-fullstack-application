import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@org/database';
import { buildPaginationMeta, normalizePagination } from '@org/pet-utils';
import { getNotificationTypeLabel } from '@org/types';

import type { Notification, Prisma } from '@org/database';
import type {
  CreateNotificationInput,
  NotificationEntity,
  NotificationQueryInput,
  PaginatedNotificationsOutput,
} from '@org/types';

export const NOTIFICATION_MESSAGES = {
  NOT_FOUND: 'Уведомление не найдено',
} as const;

@Injectable()
export class NotificationService {
  constructor(private readonly db: DatabaseService) {}

  async list(
    userId: string,
    query: NotificationQueryInput,
  ): Promise<PaginatedNotificationsOutput> {
    const normalized = normalizePagination(query);
    const where: Prisma.NotificationWhereInput = {
      userId,
      ...(query.unreadOnly ? { isRead: false } : {}),
      ...(normalized.search
        ? {
            OR: [
              {
                title: { contains: normalized.search, mode: 'insensitive' },
              },
              {
                message: { contains: normalized.search, mode: 'insensitive' },
              },
            ],
          }
        : {}),
    };

    const [total, notifications, unreadCount] = await Promise.all([
      this.db.notification.count({ where }),
      this.db.notification.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: normalized.skip,
        take: normalized.limit,
      }),
      this.db.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      pagination: buildPaginationMeta(normalized, total),
      notifications: notifications.map((item) => this.toEntity(item)),
      unreadCount,
    };
  }

  async getUnreadCount(userId: string): Promise<number> {
    return await this.db.notification.count({
      where: { userId, isRead: false },
    });
  }

  async markRead(userId: string, id: string): Promise<NotificationEntity> {
    await this.findOwned(userId, id);
    const notification = await this.db.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return this.toEntity(notification);
  }

  async markAllRead(userId: string): Promise<void> {
    await this.db.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.findOwned(userId, id);
    await this.db.notification.delete({ where: { id } });
  }

  async create(
    userId: string,
    input: CreateNotificationInput,
  ): Promise<NotificationEntity> {
    const notification = await this.db.notification.create({
      data: {
        userId,
        type: input.type ?? 'SYSTEM',
        title: input.title,
        message: input.message,
        link: input.link ?? null,
      },
    });

    return this.toEntity(notification);
  }

  async createMany(
    userIds: string[],
    input: CreateNotificationInput,
  ): Promise<void> {
    const unique = [...new Set(userIds)];

    if (unique.length === 0) {
      return;
    }

    await this.db.notification.createMany({
      data: unique.map((userId) => ({
        userId,
        type: input.type ?? 'SYSTEM',
        title: input.title,
        message: input.message,
        link: input.link ?? null,
      })),
    });
  }

  private async findOwned(userId: string, id: string): Promise<void> {
    const notification = await this.db.notification.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!notification) {
      throw new NotFoundException(NOTIFICATION_MESSAGES.NOT_FOUND);
    }
  }

  private toEntity(notification: Notification): NotificationEntity {
    const type = notification.type;

    return {
      id: notification.id,
      type,
      typeLabel: getNotificationTypeLabel(type),
      title: notification.title,
      message: notification.message,
      link: notification.link,
      isRead: notification.isRead,
      createdAt: notification.createdAt,
    };
  }
}
