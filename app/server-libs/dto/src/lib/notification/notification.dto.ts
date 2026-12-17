import { ApiProperty } from '@nestjs/swagger';
import { NOTIFICATION_TYPES } from '@org/types';
import { IsBoolean, IsOptional } from 'class-validator';

import { PaginationMetaResponseDto } from '../shared/pagination-response.dto';
import { PaginationDto } from '../shared/pagination.dto';

import type { NotificationQueryInput } from '@org/types';

export class NotificationQueryDto
  extends PaginationDto
  implements NotificationQueryInput
{
  @ApiProperty({
    description: 'Показывать только непрочитанные уведомления',
    example: true,
    type: 'boolean',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  unreadOnly?: boolean;
}

export class NotificationResponseDto {
  @ApiProperty({ description: 'Идентификатор уведомления' })
  id: string;

  @ApiProperty({
    description: 'Тип уведомления',
    enum: NOTIFICATION_TYPES,
    example: 'FEEDBACK',
  })
  type: (typeof NOTIFICATION_TYPES)[number];

  @ApiProperty({ description: 'Русская подпись типа' })
  typeLabel: string;

  @ApiProperty({ description: 'Заголовок уведомления' })
  title: string;

  @ApiProperty({ description: 'Текст уведомления' })
  message: string;

  @ApiProperty({
    description: 'Ссылка на связанный раздел приложения',
    nullable: true,
    required: false,
  })
  link: string | null;

  @ApiProperty({ description: 'Прочитано ли уведомление' })
  isRead: boolean;

  @ApiProperty({
    description: 'Дата создания',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;
}

export class PaginatedNotificationsResponseDto {
  @ApiProperty({ description: 'Метаданные пагинации' })
  pagination: PaginationMetaResponseDto;

  @ApiProperty({
    description: 'Список уведомлений',
    type: [NotificationResponseDto],
  })
  notifications: NotificationResponseDto[];

  @ApiProperty({ description: 'Количество непрочитанных уведомлений' })
  unreadCount: number;
}

export class UnreadNotificationsResponseDto {
  @ApiProperty({ description: 'Количество непрочитанных уведомлений' })
  unreadCount: number;
}
