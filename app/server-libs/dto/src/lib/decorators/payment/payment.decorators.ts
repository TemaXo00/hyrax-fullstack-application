import { applyDecorators } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PAYMENT_OFFER_TYPES } from '@org/types';
import { PAYMENT_CONFIG } from '@org/validation-config';
import { PAYMENT_MESSAGES } from '@org/validation-messages';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export function PaymentTypeField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Тип платёжного предложения',
      enum: PAYMENT_OFFER_TYPES,
      example: 'COIN_PACK',
    }),
    IsIn([...PAYMENT_OFFER_TYPES], {
      message: PAYMENT_MESSAGES.TYPE_VALIDATION.INVALID,
    }),
  );
}

export function PaymentNameField(): PropertyDecorator {
  return applyDecorators(
    ApiProperty({
      description: 'Название предложения',
      example: 'Горсть монет',
      type: 'string',
      minLength: PAYMENT_CONFIG.NAME_MIN_LENGTH,
      maxLength: PAYMENT_CONFIG.NAME_MAX_LENGTH,
    }),
    IsNotEmpty({ message: PAYMENT_MESSAGES.NAME_VALIDATION.NOT_EMPTY }),
    IsString({ message: PAYMENT_MESSAGES.NAME_VALIDATION.TYPE }),
    Length(PAYMENT_CONFIG.NAME_MIN_LENGTH, PAYMENT_CONFIG.NAME_MAX_LENGTH, {
      message: PAYMENT_MESSAGES.NAME_VALIDATION.LENGTH,
    }),
  );
}

export function PaymentDescriptionField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Описание предложения',
      type: 'string',
      nullable: true,
      maxLength: PAYMENT_CONFIG.DESCRIPTION_MAX_LENGTH,
    }),
    IsOptional(),
    IsString({ message: PAYMENT_MESSAGES.DESCRIPTION_VALIDATION.TYPE }),
    MaxLength(PAYMENT_CONFIG.DESCRIPTION_MAX_LENGTH, {
      message: PAYMENT_MESSAGES.DESCRIPTION_VALIDATION.MAX,
    }),
  );
}

export function PaymentImageIdField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Идентификатор изображения',
      type: 'string',
      nullable: true,
    }),
    IsOptional(),
    IsString({ message: PAYMENT_MESSAGES.IMAGE_ID_VALIDATION.TYPE }),
  );
}

export function PaymentPriceCentsField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Цена в копейках',
      example: 29900,
      type: 'integer',
      minimum: PAYMENT_CONFIG.PRICE_CENTS_MIN,
      maximum: PAYMENT_CONFIG.PRICE_CENTS_MAX,
      nullable: true,
    }),
    IsOptional(),
    IsInt({ message: PAYMENT_MESSAGES.PRICE_CENTS_VALIDATION.TYPE }),
    Min(PAYMENT_CONFIG.PRICE_CENTS_MIN, {
      message: PAYMENT_MESSAGES.PRICE_CENTS_VALIDATION.MIN,
    }),
    Max(PAYMENT_CONFIG.PRICE_CENTS_MAX, {
      message: PAYMENT_MESSAGES.PRICE_CENTS_VALIDATION.MAX,
    }),
  );
}

export function PaymentPriceCoinsField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Цена в игровых монетах',
      example: 500,
      type: 'integer',
      minimum: PAYMENT_CONFIG.PRICE_COINS_MIN,
      maximum: PAYMENT_CONFIG.PRICE_COINS_MAX,
      nullable: true,
    }),
    IsOptional(),
    IsInt({ message: PAYMENT_MESSAGES.PRICE_COINS_VALIDATION.TYPE }),
    Min(PAYMENT_CONFIG.PRICE_COINS_MIN, {
      message: PAYMENT_MESSAGES.PRICE_COINS_VALIDATION.MIN,
    }),
    Max(PAYMENT_CONFIG.PRICE_COINS_MAX, {
      message: PAYMENT_MESSAGES.PRICE_COINS_VALIDATION.MAX,
    }),
  );
}

export function PaymentRewardCoinsField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Награда в монетах',
      example: 1000,
      type: 'integer',
      minimum: PAYMENT_CONFIG.REWARD_COINS_MIN,
      maximum: PAYMENT_CONFIG.REWARD_COINS_MAX,
    }),
    IsOptional(),
    IsInt({ message: PAYMENT_MESSAGES.REWARD_COINS_VALIDATION.TYPE }),
    Min(PAYMENT_CONFIG.REWARD_COINS_MIN, {
      message: PAYMENT_MESSAGES.REWARD_COINS_VALIDATION.MIN,
    }),
    Max(PAYMENT_CONFIG.REWARD_COINS_MAX, {
      message: PAYMENT_MESSAGES.REWARD_COINS_VALIDATION.MAX,
    }),
  );
}

export function PaymentRewardItemField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Идентификатор косметики в награду',
      type: 'string',
      nullable: true,
    }),
    IsOptional(),
    IsString({ message: PAYMENT_MESSAGES.REWARD_ITEM_VALIDATION.TYPE }),
  );
}

export function PaymentActiveField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Доступно ли предложение',
      example: true,
      type: 'boolean',
    }),
    IsOptional(),
    IsBoolean(),
  );
}

export function PaymentSortOrderField(): PropertyDecorator {
  return applyDecorators(
    ApiPropertyOptional({
      description: 'Порядок сортировки',
      example: 10,
      type: 'integer',
      minimum: PAYMENT_CONFIG.SORT_ORDER_MIN,
      maximum: PAYMENT_CONFIG.SORT_ORDER_MAX,
    }),
    IsOptional(),
    IsInt({ message: PAYMENT_MESSAGES.SORT_ORDER_VALIDATION.TYPE }),
    Min(PAYMENT_CONFIG.SORT_ORDER_MIN, {
      message: PAYMENT_MESSAGES.SORT_ORDER_VALIDATION.MIN,
    }),
    Max(PAYMENT_CONFIG.SORT_ORDER_MAX, {
      message: PAYMENT_MESSAGES.SORT_ORDER_VALIDATION.MAX,
    }),
  );
}
