import { ApiProperty } from '@nestjs/swagger';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES } from '@org/types';

import { PaginationMetaResponseDto } from '../shared/pagination-response.dto';

import type {
  FeedbackAuthorEntity,
  FeedbackEntity,
  PaginatedFeedbackOutput,
} from '@org/types';

export class FeedbackAuthorResponseDto implements FeedbackAuthorEntity {
  @ApiProperty({ description: 'Идентификатор пользователя' })
  id: string;

  @ApiProperty({ description: 'Никнейм пользователя', example: 'joe_doe' })
  nickname: string;
}

export class FeedbackResponseDto implements FeedbackEntity {
  @ApiProperty({ description: 'Идентификатор обращения' })
  id: string;

  @ApiProperty({
    description: 'Идентификатор автора обращения',
    nullable: true,
  })
  userId: string | null;

  @ApiProperty({
    description: 'Автор обращения',
    type: FeedbackAuthorResponseDto,
    nullable: true,
  })
  user: FeedbackAuthorResponseDto | null;

  @ApiProperty({
    description: 'Контакт для связи',
    example: 'player@example.com',
    nullable: true,
    required: false,
  })
  contact: string | null;

  @ApiProperty({
    description: 'Категория обращения',
    enum: FEEDBACK_CATEGORIES,
    example: 'IDEA',
  })
  category: (typeof FEEDBACK_CATEGORIES)[number];

  @ApiProperty({ description: 'Русская подпись категории', example: 'Идея' })
  categoryLabel: string;

  @ApiProperty({
    description: 'Текст обращения',
    example: 'Хочется больше фонов для питомца',
  })
  message: string;

  @ApiProperty({
    description: 'Статус обращения',
    enum: FEEDBACK_STATUSES,
    example: 'NEW',
  })
  status: (typeof FEEDBACK_STATUSES)[number];

  @ApiProperty({ description: 'Русская подпись статуса', example: 'Новое' })
  statusLabel: string;

  @ApiProperty({
    description: 'Идентификатор назначенного администратора',
    nullable: true,
    required: false,
  })
  assignedAdminId: string | null;

  @ApiProperty({
    description: 'Назначенный администратор',
    type: FeedbackAuthorResponseDto,
    nullable: true,
    required: false,
  })
  assignedAdmin: FeedbackAuthorResponseDto | null;

  @ApiProperty({
    description: 'Комментарий администратора',
    nullable: true,
    required: false,
  })
  adminComment: string | null;

  @ApiProperty({
    description: 'Дата создания',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Дата обновления',
    type: String,
    format: 'date-time',
  })
  updatedAt: Date;
}

export class PaginatedFeedbackResponseDto implements PaginatedFeedbackOutput {
  @ApiProperty({
    description: 'Метаданные пагинации',
    type: PaginationMetaResponseDto,
  })
  pagination: PaginationMetaResponseDto;

  @ApiProperty({
    description: 'Список обращений',
    type: [FeedbackResponseDto],
  })
  feedback: FeedbackResponseDto[];
}
