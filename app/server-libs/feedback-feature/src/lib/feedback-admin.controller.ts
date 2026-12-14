import { Body, Param } from '@nestjs/common';
import {
  FeedbackQueryDto,
  FeedbackResponseDto,
  PaginatedFeedbackResponseDto,
  UpdateFeedbackAdminDto,
} from '@org/dto';
import {
  DELETEProtectedMethod,
  GETProtectedMethod,
  HTTPController,
  PATCHProtectedMethod,
  QUERYProtectedMethod,
} from '@org/http-decorators';
import { FEEDBACK_ADMIN_ROUTES } from '@org/types';
import { FEEDBACK_MESSAGES } from '@org/validation-messages';

import { FeedbackService } from './feedback.service';

import type { FeedbackEntity, PaginatedFeedbackOutput } from '@org/types';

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
      'Меняет статус обращения и комментарий администратора. Доступно только администраторам. Возвращаемый тип данных - FeedbackEntity.',
    requestDto: UpdateFeedbackAdminDto,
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
  async updateFeedback(
    @Param('id') id: string,
    @Body() dto: UpdateFeedbackAdminDto,
  ): Promise<FeedbackEntity> {
    return await this.service.updateFeedback(id, dto);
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
