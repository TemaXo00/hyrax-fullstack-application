import { Body, Param } from '@nestjs/common';
import {
  CreatePaymentOfferDto,
  PaymentOfferResponseDto,
  UpdatePaymentOfferDto,
} from '@org/dto';
import {
  CurrentUser,
  DELETEProtectedMethod,
  GETProtectedMethod,
  HTTPController,
  PATCHProtectedMethod,
  POSTProtectedMethod,
} from '@org/http-decorators';
import { PAYMENT_ADMIN_ROUTES } from '@org/types';
import { PAYMENT_MESSAGES } from '@org/validation-messages';

import { PaymentAdminService } from './payment-admin.service';

import type { AuthenticatedUser, PaymentOfferEntity } from '@org/types';

@HTTPController({
  path: PAYMENT_ADMIN_ROUTES.BASE,
  tag: 'Shop / Admin / Payments',
})
export class PaymentAdminController {
  constructor(private readonly service: PaymentAdminService) {}

  @GETProtectedMethod({
    path: PAYMENT_ADMIN_ROUTES.LIST,
    summary: 'Список платёжных предложений',
    operationDesc:
      'Возвращает все платёжные предложения, включая неактивные. Доступно только администраторам. Возвращаемый тип данных - PaymentOfferEntity[].',
    responseDto: PaymentOfferResponseDto,
    responseIsArray: true,
    roles: ['ADMIN'],
  })
  async getOffers(): Promise<PaymentOfferEntity[]> {
    return await this.service.getOffers();
  }

  @POSTProtectedMethod({
    path: PAYMENT_ADMIN_ROUTES.LIST,
    summary: 'Создание платёжного предложения',
    operationDesc:
      'Создаёт набор монет, бокс с наградами или покупку за монеты. Доступно только администраторам. Возвращаемый тип данных - PaymentOfferEntity.',
    requestDto: CreatePaymentOfferDto,
    responseDto: PaymentOfferResponseDto,
    errors: [
      {
        status: 400,
        description: 'Некорректная конфигурация цены или награды',
        message: PAYMENT_MESSAGES.INVALID_PRICE,
      },
      {
        status: 404,
        description: 'Предмет награды не найден',
        message: PAYMENT_MESSAGES.REWARD_ITEM_NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async createOffer(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePaymentOfferDto,
  ): Promise<PaymentOfferEntity> {
    return await this.service.createOffer(user.id, dto);
  }

  @PATCHProtectedMethod({
    path: PAYMENT_ADMIN_ROUTES.ITEM,
    summary: 'Обновление платёжного предложения',
    operationDesc:
      'Меняет поля платёжного предложения. Доступно только администраторам. Возвращаемый тип данных - PaymentOfferEntity.',
    requestDto: UpdatePaymentOfferDto,
    responseDto: PaymentOfferResponseDto,
    errors: [
      {
        status: 400,
        description: 'Некорректная конфигурация цены или награды',
        message: PAYMENT_MESSAGES.INVALID_PRICE,
      },
      {
        status: 404,
        description: 'Предложение или предмет награды не найдены',
        message: PAYMENT_MESSAGES.OFFER_NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async updateOffer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdatePaymentOfferDto,
  ): Promise<PaymentOfferEntity> {
    return await this.service.updateOffer(user.id, id, dto);
  }

  @DELETEProtectedMethod({
    path: PAYMENT_ADMIN_ROUTES.ITEM,
    summary: 'Удаление платёжного предложения',
    operationDesc:
      'Удаляет платёжное предложение. История покупок сохраняется. Доступно только администраторам. Возвращаемый тип данных - void.',
    errors: [
      {
        status: 404,
        description: 'Предложение не найдено',
        message: PAYMENT_MESSAGES.OFFER_NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async deleteOffer(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    await this.service.deleteOffer(user.id, id);
  }
}
