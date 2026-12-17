import { Body } from '@nestjs/common';
import {
  CreateFeedbackDto,
  FeedbackQueryDto,
  FeedbackResponseDto,
  PaginatedFeedbackResponseDto,
} from '@org/dto';
import {
  CurrentUser,
  HTTPController,
  POSTProtectedMethod,
  QUERYProtectedMethod,
} from '@org/http-decorators';
import { FEEDBACK_ROUTES } from '@org/types';

import { FeedbackService } from './feedback.service';

import type {
  AuthenticatedUser,
  FeedbackEntity,
  PaginatedFeedbackOutput,
} from '@org/types';

@HTTPController({
  path: FEEDBACK_ROUTES.BASE,
  tag: 'Feedback',
})
export class FeedbackController {
  constructor(private readonly service: FeedbackService) {}

  @POSTProtectedMethod({
    path: FEEDBACK_ROUTES.CREATE,
    summary: 'Отправить обращение',
    operationDesc:
      'Создаёт обращение обратной связи от имени текущего пользователя. Возвращаемый тип данных - FeedbackEntity.',
    requestDto: CreateFeedbackDto,
    responseDto: FeedbackResponseDto,
  })
  async create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateFeedbackDto,
  ): Promise<FeedbackEntity> {
    return await this.service.create(user.id, dto);
  }

  @QUERYProtectedMethod({
    path: FEEDBACK_ROUTES.MY,
    summary: 'Мои обращения',
    operationDesc:
      'Возвращает постраничный список обращений текущего пользователя с фильтрами по категории и статусу. Возвращаемый тип данных - PaginatedFeedbackOutput.',
    requestDto: FeedbackQueryDto,
    responseDto: PaginatedFeedbackResponseDto,
  })
  async getMyFeedback(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: FeedbackQueryDto,
  ): Promise<PaginatedFeedbackOutput> {
    return await this.service.getMyFeedback(user.id, dto);
  }
}
