import { PartialType } from '@nestjs/swagger';

import {
  PaymentActiveField,
  PaymentDescriptionField,
  PaymentImageIdField,
  PaymentNameField,
  PaymentPriceCentsField,
  PaymentPriceCoinsField,
  PaymentRewardCoinsField,
  PaymentRewardItemField,
  PaymentSortOrderField,
  PaymentTypeField,
} from '../decorators/payment/payment.decorators';

import type {
  CreatePaymentOfferInput,
  UpdatePaymentOfferInput,
} from '@org/types';

export class CreatePaymentOfferDto implements CreatePaymentOfferInput {
  @PaymentTypeField()
  type: CreatePaymentOfferInput['type'];

  @PaymentNameField()
  name: string;

  @PaymentDescriptionField()
  description?: string | null;

  @PaymentImageIdField()
  imageId?: string | null;

  @PaymentPriceCentsField()
  priceCents?: number | null;

  @PaymentPriceCoinsField()
  priceCoins?: number | null;

  @PaymentRewardCoinsField()
  rewardCoins?: number;

  @PaymentRewardItemField()
  rewardItemId?: string | null;

  @PaymentActiveField()
  isActive?: boolean;

  @PaymentSortOrderField()
  sortOrder?: number;
}

export class UpdatePaymentOfferDto
  extends PartialType(CreatePaymentOfferDto)
  implements UpdatePaymentOfferInput {}
