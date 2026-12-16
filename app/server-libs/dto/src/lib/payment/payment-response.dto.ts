import { ApiProperty } from '@nestjs/swagger';
import { PAYMENT_OFFER_TYPES } from '@org/types';

import { CosmeticResponseDto } from '../cosmetic/cosmetic-response.dto';

import type { PaymentOfferEntity, PaymentPurchaseEntity } from '@org/types';

export class PaymentOfferResponseDto implements PaymentOfferEntity {
  @ApiProperty({ description: 'Идентификатор предложения' })
  id: string;

  @ApiProperty({
    description: 'Тип предложения',
    enum: PAYMENT_OFFER_TYPES,
    example: 'COIN_PACK',
  })
  type: (typeof PAYMENT_OFFER_TYPES)[number];

  @ApiProperty({ description: 'Русская подпись типа' })
  typeLabel: string;

  @ApiProperty({ description: 'Название предложения' })
  name: string;

  @ApiProperty({ description: 'Описание', nullable: true, required: false })
  description: string | null;

  @ApiProperty({ description: 'Изображение', nullable: true, required: false })
  imageId: string | null;

  @ApiProperty({
    description: 'Цена в копейках',
    nullable: true,
    required: false,
  })
  priceCents: number | null;

  @ApiProperty({
    description: 'Цена в монетах',
    nullable: true,
    required: false,
  })
  priceCoins: number | null;

  @ApiProperty({ description: 'Награда в монетах' })
  rewardCoins: number;

  @ApiProperty({
    description: 'Идентификатор предмета в награду',
    nullable: true,
    required: false,
  })
  rewardItemId: string | null;

  @ApiProperty({
    description: 'Предмет в награду',
    type: CosmeticResponseDto,
    nullable: true,
    required: false,
  })
  rewardItem: CosmeticResponseDto | null;

  @ApiProperty({ description: 'Доступно ли предложение' })
  isActive: boolean;

  @ApiProperty({ description: 'Порядок сортировки' })
  sortOrder: number;

  @ApiProperty({ description: 'Дата создания' })
  createdAt: Date;

  @ApiProperty({ description: 'Дата обновления' })
  updatedAt: Date;
}

export class PaymentPurchaseResponseDto implements PaymentPurchaseEntity {
  @ApiProperty({ description: 'Идентификатор покупки' })
  id: string;

  @ApiProperty({ description: 'Идентификатор предложения', nullable: true })
  offerId: string | null;

  @ApiProperty({ description: 'Название предложения' })
  offerName: string;

  @ApiProperty({
    description: 'Тип предложения',
    enum: PAYMENT_OFFER_TYPES,
  })
  offerType: (typeof PAYMENT_OFFER_TYPES)[number];

  @ApiProperty({ description: 'Русская подпись типа' })
  offerTypeLabel: string;

  @ApiProperty({ description: 'Списано копеек', nullable: true })
  spentCents: number | null;

  @ApiProperty({ description: 'Списано монет', nullable: true })
  spentCoins: number | null;

  @ApiProperty({ description: 'Начислено монет' })
  rewardCoins: number;

  @ApiProperty({
    description: 'Идентификатор полученного предмета',
    nullable: true,
  })
  rewardItemId: string | null;

  @ApiProperty({
    description: 'Полученный предмет',
    type: CosmeticResponseDto,
    nullable: true,
    required: false,
  })
  rewardItem: CosmeticResponseDto | null;

  @ApiProperty({ description: 'Баланс монет после покупки' })
  coinsBalance: string;

  @ApiProperty({ description: 'Дата покупки' })
  createdAt: Date;
}
