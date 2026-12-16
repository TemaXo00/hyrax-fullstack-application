import { Param } from '@nestjs/common';
import { PaymentOfferResponseDto, PaymentPurchaseResponseDto } from '@org/dto';
import {
  CurrentUser,
  GETProtectedMethod,
  HTTPController,
  POSTProtectedMethod,
} from '@org/http-decorators';
import { PAYMENT_SHOP_ROUTES } from '@org/types';
import { PAYMENT_MESSAGES } from '@org/validation-messages';

import { PaymentShopService } from './payment-shop.service';

import type {
  AuthenticatedUser,
  PaymentOfferEntity,
  PaymentPurchaseEntity,
} from '@org/types';

@HTTPController({ path: PAYMENT_SHOP_ROUTES.BASE, tag: 'Shop / Payments' })
export class PaymentShopController {
  constructor(private readonly service: PaymentShopService) {}

  @GETProtectedMethod({
    path: PAYMENT_SHOP_ROUTES.LIST,
    summary: 'Платёжные предложения',
    operationDesc:
      'Возвращает активные наборы монет, боксы и покупки за монеты. Возвращаемый тип данных - PaymentOfferEntity[].',
    responseDto: PaymentOfferResponseDto,
    responseIsArray: true,
  })
  async getOffers(): Promise<PaymentOfferEntity[]> {
    return await this.service.getOffers();
  }

  @POSTProtectedMethod({
    path: PAYMENT_SHOP_ROUTES.BUY,
    summary: 'Покупка предложения',
    operationDesc:
      'Оформляет покупку предложения без реальной платёжной системы: списывает монеты или имитирует оплату, начисляет награды и создаёт уведомление. Возвращаемый тип данных - PaymentPurchaseEntity.',
    responseDto: PaymentPurchaseResponseDto,
    errors: [
      {
        status: 400,
        description: 'Предложение недоступно или недостаточно монет',
        message: PAYMENT_MESSAGES.INSUFFICIENT_COINS(0, '0'),
      },
      {
        status: 404,
        description: 'Предложение не найдено',
        message: PAYMENT_MESSAGES.OFFER_NOT_FOUND,
      },
    ],
  })
  async purchase(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PaymentPurchaseEntity> {
    return await this.service.purchase(user.id, id);
  }
}
