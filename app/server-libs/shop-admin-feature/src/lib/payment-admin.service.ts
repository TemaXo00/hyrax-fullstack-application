import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '@org/database';
import { mapPaymentOffer } from '@org/shop-feature';
import { ADMIN_LOG_ACTIONS } from '@org/types';
import { PAYMENT_MESSAGES } from '@org/validation-messages';

import type { PaymentOffer, Prisma } from '@org/database';
import type {
  CreatePaymentOfferInput,
  PaymentOfferAdminServiceContract,
  PaymentOfferEntity,
  UpdatePaymentOfferInput,
} from '@org/types';

const OFFER_INCLUDE = {
  rewardItem: true,
} as const;

interface OfferPriceConfig {
  type: CreatePaymentOfferInput['type'];
  priceCents: number | null;
  priceCoins: number | null;
  rewardCoins: number;
  rewardItemId: string | null;
}

@Injectable()
export class PaymentAdminService implements PaymentOfferAdminServiceContract {
  constructor(private readonly db: DatabaseService) {}

  async getOffers(): Promise<PaymentOfferEntity[]> {
    const offers = await this.db.paymentOffer.findMany({
      include: OFFER_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return offers.map(mapPaymentOffer);
  }

  async createOffer(
    adminId: string,
    input: CreatePaymentOfferInput,
  ): Promise<PaymentOfferEntity> {
    const rewardCoins = input.rewardCoins ?? 0;
    const config: OfferPriceConfig = {
      type: input.type,
      priceCents: input.priceCents ?? null,
      priceCoins: input.priceCoins ?? null,
      rewardCoins,
      rewardItemId: input.rewardItemId ?? null,
    };

    this.validateOffer(config);
    await this.assertRewardItem(config.rewardItemId);

    const offer = await this.db.paymentOffer.create({
      data: {
        type: config.type,
        name: input.name.trim(),
        description: input.description?.trim() || null,
        imageId: input.imageId ?? null,
        priceCents: config.priceCents,
        priceCoins: config.priceCoins,
        rewardCoins: config.rewardCoins,
        rewardItemId: config.rewardItemId,
        isActive: input.isActive ?? true,
        sortOrder: input.sortOrder ?? 0,
      },
      include: OFFER_INCLUDE,
    });

    await this.log(adminId, ADMIN_LOG_ACTIONS.PAYMENT_OFFER_CREATED, offer.id);

    return mapPaymentOffer(offer);
  }

  async updateOffer(
    adminId: string,
    offerId: string,
    input: UpdatePaymentOfferInput,
  ): Promise<PaymentOfferEntity> {
    const existing = await this.findOffer(offerId);
    const config: OfferPriceConfig = {
      type: input.type ?? existing.type,
      priceCents:
        input.priceCents !== undefined ? input.priceCents : existing.priceCents,
      priceCoins:
        input.priceCoins !== undefined ? input.priceCoins : existing.priceCoins,
      rewardCoins: input.rewardCoins ?? existing.rewardCoins,
      rewardItemId:
        input.rewardItemId !== undefined
          ? input.rewardItemId
          : existing.rewardItemId,
    };

    this.validateOffer(config);
    await this.assertRewardItem(config.rewardItemId);

    const data: Prisma.PaymentOfferUncheckedUpdateInput = {
      type: config.type,
      priceCents: config.priceCents,
      priceCoins: config.priceCoins,
      rewardCoins: config.rewardCoins,
      rewardItemId: config.rewardItemId,
    };

    if (input.name !== undefined) {
      data.name = input.name.trim();
    }

    if (input.description !== undefined) {
      data.description = input.description?.trim() || null;
    }

    if (input.imageId !== undefined) {
      data.imageId = input.imageId;
    }

    if (input.isActive !== undefined) {
      data.isActive = input.isActive;
    }

    if (input.sortOrder !== undefined) {
      data.sortOrder = input.sortOrder;
    }

    const offer = await this.db.paymentOffer.update({
      where: { id: offerId },
      data,
      include: OFFER_INCLUDE,
    });

    await this.log(adminId, ADMIN_LOG_ACTIONS.PAYMENT_OFFER_UPDATED, offer.id);

    return mapPaymentOffer(offer);
  }

  async deleteOffer(adminId: string, offerId: string): Promise<void> {
    await this.findOffer(offerId);
    await this.db.paymentOffer.delete({ where: { id: offerId } });
    await this.log(adminId, ADMIN_LOG_ACTIONS.PAYMENT_OFFER_DELETED, offerId);
  }

  private validateOffer(config: OfferPriceConfig): void {
    if (config.priceCents !== null && config.priceCoins !== null) {
      throw new BadRequestException(PAYMENT_MESSAGES.INVALID_PRICE);
    }

    if (config.rewardCoins <= 0 && !config.rewardItemId) {
      throw new BadRequestException(PAYMENT_MESSAGES.INVALID_REWARD);
    }

    if (config.type === 'COIN_PACK') {
      if (config.priceCents === null || config.priceCoins !== null) {
        throw new BadRequestException(PAYMENT_MESSAGES.INVALID_COIN_PACK);
      }

      return;
    }

    if (config.type === 'COIN_PURCHASE') {
      if (config.priceCoins === null || config.priceCents !== null) {
        throw new BadRequestException(PAYMENT_MESSAGES.INVALID_COIN_PURCHASE);
      }

      return;
    }

    if (config.priceCents === null && config.priceCoins === null) {
      throw new BadRequestException(PAYMENT_MESSAGES.INVALID_PRICE);
    }
  }

  private async assertRewardItem(itemId: string | null): Promise<void> {
    if (!itemId) {
      return;
    }

    const item = await this.db.cosmetic.findUnique({
      where: { id: itemId },
      select: { id: true },
    });

    if (!item) {
      throw new NotFoundException(PAYMENT_MESSAGES.REWARD_ITEM_NOT_FOUND);
    }
  }

  private async findOffer(offerId: string): Promise<PaymentOffer> {
    const offer = await this.db.paymentOffer.findUnique({
      where: { id: offerId },
    });

    if (!offer) {
      throw new NotFoundException(PAYMENT_MESSAGES.OFFER_NOT_FOUND);
    }

    return offer;
  }

  private async log(
    adminId: string,
    action: (typeof ADMIN_LOG_ACTIONS)[keyof typeof ADMIN_LOG_ACTIONS],
    offerId: string,
  ): Promise<void> {
    await this.db.adminLog.create({
      data: {
        adminId,
        action,
        details: { offerId },
      },
    });
  }
}
