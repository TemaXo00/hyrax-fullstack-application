import { Body, Param } from '@nestjs/common';
import {
  NotificationQueryDto,
  NotificationResponseDto,
  PaginatedNotificationsResponseDto,
  UnreadNotificationsResponseDto,
} from '@org/dto';
import {
  CurrentUser,
  DELETEProtectedMethod,
  GETProtectedMethod,
  HTTPController,
  PATCHProtectedMethod,
  QUERYProtectedMethod,
} from '@org/http-decorators';
import { NOTIFICATION_ROUTES } from '@org/types';

import { NotificationService } from './notification.service';

import type {
  AuthenticatedUser,
  NotificationEntity,
  PaginatedNotificationsOutput,
} from '@org/types';

@HTTPController({ path: NOTIFICATION_ROUTES.BASE, tag: 'Notifications' })
export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  @QUERYProtectedMethod({
    path: NOTIFICATION_ROUTES.LIST,
    summary: 'Мои уведомления',
    operationDesc:
      'Возвращает постраничный список уведомлений текущего пользователя и количество непрочитанных. Возвращаемый тип данных - PaginatedNotificationsOutput.',
    requestDto: NotificationQueryDto,
    responseDto: PaginatedNotificationsResponseDto,
  })
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: NotificationQueryDto,
  ): Promise<PaginatedNotificationsOutput> {
    return await this.service.list(user.id, dto);
  }

  @GETProtectedMethod({
    path: NOTIFICATION_ROUTES.UNREAD_COUNT,
    summary: 'Количество непрочитанных',
    operationDesc:
      'Возвращает количество непрочитанных уведомлений текущего пользователя. Возвращаемый тип данных - { unreadCount: number }.',
    responseDto: UnreadNotificationsResponseDto,
  })
  async unreadCount(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<{ unreadCount: number }> {
    return { unreadCount: await this.service.getUnreadCount(user.id) };
  }

  @PATCHProtectedMethod({
    path: NOTIFICATION_ROUTES.READ,
    summary: 'Прочитать уведомление',
    operationDesc:
      'Отмечает уведомление текущего пользователя прочитанным. Возвращаемый тип данных - NotificationEntity.',
    responseDto: NotificationResponseDto,
  })
  async markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<NotificationEntity> {
    return await this.service.markRead(user.id, id);
  }

  @PATCHProtectedMethod({
    path: NOTIFICATION_ROUTES.READ_ALL,
    summary: 'Прочитать все уведомления',
    operationDesc:
      'Отмечает все уведомления текущего пользователя прочитанными. Возвращаемый тип данных - void.',
  })
  async markAllRead(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.service.markAllRead(user.id);
  }

  @DELETEProtectedMethod({
    path: NOTIFICATION_ROUTES.DELETE,
    summary: 'Удалить уведомление',
    operationDesc:
      'Удаляет уведомление текущего пользователя. Возвращаемый тип данных - void.',
  })
  async remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.service.remove(user.id, id);
  }
}
