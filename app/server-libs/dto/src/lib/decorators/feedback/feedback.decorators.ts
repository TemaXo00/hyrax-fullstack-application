import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { FEEDBACK_CATEGORIES, FEEDBACK_STATUSES } from '@org/types';
import { FEEDBACK_CONFIG } from '@org/validation-config';
import { FEEDBACK_MESSAGES } from '@org/validation-messages';
import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

export function FeedbackCategoryField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Категория обращения',
      enum: FEEDBACK_CATEGORIES,
      example: 'IDEA',
    }),
    IsNotEmpty({ message: FEEDBACK_MESSAGES.CATEGORY_VALIDATION.NOT_EMPTY }),
    IsIn([...FEEDBACK_CATEGORIES], {
      message: FEEDBACK_MESSAGES.CATEGORY_VALIDATION.INVALID,
    }),
  );
}

export function FeedbackMessageField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Текст обращения',
      example: 'Хочется больше фонов для питомца',
      type: 'string',
      minLength: FEEDBACK_CONFIG.MESSAGE_MIN_LENGTH,
      maxLength: FEEDBACK_CONFIG.MESSAGE_MAX_LENGTH,
    }),
    IsNotEmpty({ message: FEEDBACK_MESSAGES.MESSAGE_VALIDATION.NOT_EMPTY }),
    IsString({ message: FEEDBACK_MESSAGES.MESSAGE_VALIDATION.TYPE }),
    Length(
      FEEDBACK_CONFIG.MESSAGE_MIN_LENGTH,
      FEEDBACK_CONFIG.MESSAGE_MAX_LENGTH,
      { message: FEEDBACK_MESSAGES.MESSAGE_VALIDATION.LENGTH },
    ),
  );
}

export function FeedbackContactField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Контакт для связи: почта, телефон или другое',
      example: 'player@example.com',
      type: 'string',
      required: false,
      nullable: true,
      maxLength: FEEDBACK_CONFIG.CONTACT_MAX_LENGTH,
    }),
    IsOptional(),
    IsString({ message: FEEDBACK_MESSAGES.CONTACT_VALIDATION.TYPE }),
    MaxLength(FEEDBACK_CONFIG.CONTACT_MAX_LENGTH, {
      message: FEEDBACK_MESSAGES.CONTACT_VALIDATION.MAX,
    }),
  );
}

export function FeedbackAssignedAdminField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Идентификатор администратора, назначенного на обращение',
      example: '0194f3f7-6a0a-7c4e-9f1e-7f22f1f5c001',
      type: 'string',
      required: false,
      nullable: true,
    }),
    IsOptional(),
    IsString({ message: FEEDBACK_MESSAGES.ASSIGNED_ADMIN_VALIDATION.TYPE }),
  );
}

export function FeedbackAssignedAdminFilterField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Фильтр по назначенному администратору',
      example: '0194f3f7-6a0a-7c4e-9f1e-7f22f1f5c001',
      type: 'string',
      required: false,
    }),
    IsOptional(),
    IsString({ message: FEEDBACK_MESSAGES.ASSIGNED_ADMIN_VALIDATION.TYPE }),
  );
}

export function FeedbackUnassignedFilterField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Показывать только неназначенные обращения',
      example: true,
      type: 'boolean',
      required: false,
    }),
    IsOptional(),
    IsBoolean(),
  );
}

export function FeedbackStatusField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Статус обращения',
      enum: FEEDBACK_STATUSES,
      example: 'IN_PROGRESS',
      required: false,
    }),
    IsOptional(),
    IsIn([...FEEDBACK_STATUSES], {
      message: FEEDBACK_MESSAGES.STATUS_VALIDATION.INVALID,
    }),
  );
}

export function FeedbackCategoryFilterField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Фильтр по категории',
      enum: FEEDBACK_CATEGORIES,
      required: false,
    }),
    IsOptional(),
    IsIn([...FEEDBACK_CATEGORIES], {
      message: FEEDBACK_MESSAGES.CATEGORY_VALIDATION.INVALID,
    }),
  );
}

export function FeedbackStatusFilterField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Фильтр по статусу',
      enum: FEEDBACK_STATUSES,
      required: false,
    }),
    IsOptional(),
    IsIn([...FEEDBACK_STATUSES], {
      message: FEEDBACK_MESSAGES.STATUS_VALIDATION.INVALID,
    }),
  );
}

export function FeedbackAdminCommentField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Комментарий администратора',
      example: 'Добавим в следующем обновлении',
      type: 'string',
      required: false,
      nullable: true,
      maxLength: FEEDBACK_CONFIG.ADMIN_COMMENT_MAX_LENGTH,
    }),
    IsOptional(),
    IsString({ message: FEEDBACK_MESSAGES.ADMIN_COMMENT_VALIDATION.TYPE }),
    MaxLength(FEEDBACK_CONFIG.ADMIN_COMMENT_MAX_LENGTH, {
      message: FEEDBACK_MESSAGES.ADMIN_COMMENT_VALIDATION.MAX,
    }),
  );
}
