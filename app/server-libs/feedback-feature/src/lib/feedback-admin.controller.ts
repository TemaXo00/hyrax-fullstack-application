import { Body, Param } from '@nestjs/common';
import {
  FeedbackQueryDto,
  FeedbackResponseDto,
  PaginatedFeedbackResponseDto,
  UpdateFeedbackAdminDto,
} from '@org/dto';
import {
  CurrentUser,
  DELETEProtectedMethod,
  GETProtectedMethod,
  HTTPController,
  PATCHProtectedMethod,
  QUERYProtectedMethod,
} from '@org/http-decorators';
import { FEEDBACK_ADMIN_ROUTES } from '@org/types';
import { FEEDBACK_MESSAGES } from '@org/validation-messages';

import { FeedbackService } from './feedback.service';

import type {
  AuthenticatedUser,
  FeedbackEntity,
  PaginatedFeedbackOutput,
} from '@org/types';

@HTTPController({
  path: FEEDBACK_ADMIN_ROUTES.BASE,
  tag: 'Feedback / Admin',
})
export class FeedbackAdminController {
  constructor(private readonly service: FeedbackService) {}

  @QUERYProtectedMethod({
    path: FEEDBACK_ADMIN_ROUTES.LIST,
    summary: 'Список обращений',
    operationDesc:
      'Возвращает постраничный список обращений с фильтрами по категории и статусу. Поддерживает поиск по тексту и никнейму. Доступно только администраторам. Возвращаемый тип данных - PaginatedFeedbackOutput.',
    requestDto: FeedbackQueryDto,
    responseDto: PaginatedFeedbackResponseDto,
    roles: ['ADMIN'],
  })
  async getFeedback(
    @Body() dto: FeedbackQueryDto,
  ): Promise<PaginatedFeedbackOutput> {
    return await this.service.getFeedback(dto);
  }

  @GETProtectedMethod({
    path: FEEDBACK_ADMIN_ROUTES.ITEM,
    summary: 'Обращение по ID',
    operationDesc:
      'Возвращает обращение обратной связи по идентификатору. Доступно только администраторам. Возвращаемый тип данных - FeedbackEntity.',
    responseDto: FeedbackResponseDto,
    errors: [
      {
        status: 404,
        description: 'Обращение не найдено',
        message: FEEDBACK_MESSAGES.NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async getFeedbackById(@Param('id') id: string): Promise<FeedbackEntity> {
    return await this.service.getFeedbackById(id);
  }

  @PATCHProtectedMethod({
    path: FEEDBACK_ADMIN_ROUTES.ITEM,
    summary: 'Обновление обращения',
    operationDesc:
      'Меняет статус, комментарий и назначенного администратора. Закрытые обращения и обращения, назначенные на другого администратора, изменять нельзя. Возвращаемый тип данных - FeedbackEntity.',
    requestDto: UpdateFeedbackAdminDto,
    responseDto: FeedbackResponseDto,
    errors: [
      {
        status: 400,
        description: 'Обращение закрыто',
        message: FEEDBACK_MESSAGES.CLOSED,
      },
      {
        status: 403,
        description: 'Обращение назначено на другого администратора',
        message: FEEDBACK_MESSAGES.ASSIGNED_TO_OTHER,
      },
      {
        status: 404,
        description: 'Обращение или администратор не найдены',
        message: FEEDBACK_MESSAGES.NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async updateFeedback(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateFeedbackAdminDto,
  ): Promise<FeedbackEntity> {
    return await this.service.updateFeedback(id, user.id, dto);
  }

  @DELETEProtectedMethod({
    path: FEEDBACK_ADMIN_ROUTES.ITEM,
    summary: 'Удаление обращения',
    operationDesc:
      'Удаляет обращение обратной связи. Доступно только администраторам. Возвращаемый тип данных - void.',
    errors: [
      {
        status: 404,
        description: 'Обращение не найдено',
        message: FEEDBACK_MESSAGES.NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async deleteFeedback(@Param('id') id: string): Promise<void> {
    await this.service.deleteFeedback(id);
  }
}
