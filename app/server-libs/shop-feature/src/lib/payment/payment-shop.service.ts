import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '@org/database';
import { NotificationService } from '@org/notification-feature';
import { CACHE_KEYS, RedisService } from '@org/redis';
import { PAYMENT_MESSAGES, PET_MESSAGES } from '@org/validation-messages';

import { mapPaymentOffer, mapPaymentPurchase } from './payment.mapper';

import type { PaymentOffer } from '@org/database';
import type {
  PaymentOfferEntity,
  PaymentPurchaseEntity,
  PaymentShopServiceContract,
} from '@org/types';

const OFFER_INCLUDE = {
  rewardItem: true,
} as const;

@Injectable()
export class PaymentShopService implements PaymentShopServiceContract {
  constructor(
    private readonly db: DatabaseService,
    private readonly redis: RedisService,
    private readonly notifications: NotificationService,
  ) {}

  async getOffers(): Promise<PaymentOfferEntity[]> {
    const offers = await this.db.paymentOffer.findMany({
      where: { isActive: true },
      include: OFFER_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    return offers.map(mapPaymentOffer);
  }

  async purchase(
    userId: string,
    offerId: string,
  ): Promise<PaymentPurchaseEntity> {
    const result = await this.db.$transaction(async (tx) => {
      const offer = await tx.paymentOffer.findUnique({
        where: { id: offerId },
        include: OFFER_INCLUDE,
      });

      if (!offer) {
        throw new NotFoundException(PAYMENT_MESSAGES.OFFER_NOT_FOUND);
      }

      if (!offer.isActive) {
        throw new BadRequestException(PAYMENT_MESSAGES.OFFER_INACTIVE);
      }

      this.assertOfferConfig(offer);

      const stats = await tx.playerStatistic.findUnique({
        where: { playerId: userId },
      });

      if (!stats) {
        throw new NotFoundException(PET_MESSAGES.STATISTICS_NOT_FOUND);
      }

      const priceCoins = offer.priceCoins === null ? 0 : offer.priceCoins;

      if (BigInt(priceCoins) > stats.coins) {
        throw new BadRequestException(
          PAYMENT_MESSAGES.INSUFFICIENT_COINS(
            priceCoins,
            stats.coins.toString(),
          ),
        );
      }

      let itemGranted = false;

      if (offer.rewardItemId) {
        const existingItem = await tx.cosmeticInventory.findUnique({
          where: {
            cosmeticId_userId: {
              cosmeticId: offer.rewardItemId,
              userId,
            },
          },
          select: { id: true },
        });

        if (!existingItem) {
          await tx.cosmeticInventory.create({
            data: {
              userId,
              cosmeticId: offer.rewardItemId,
              isEquipped: false,
            },
          });
          itemGranted = true;
        }
      }

      const delta = BigInt(offer.rewardCoins) - BigInt(priceCoins);

      const updatedStats = await tx.playerStatistic.update({
        where: { id: stats.id },
        data: {
          ...(delta >= BigInt(0)
            ? { coins: { increment: delta } }
            : { coins: { decrement: -delta } }),
        },
      });

      const purchase = await tx.paymentPurchase.create({
        data: {
          userId,
          offerId: offer.id,
          offerName: offer.name,
          offerType: offer.type,
          spentCents: offer.priceCents,
          spentCoins: offer.priceCoins,
          rewardCoins: offer.rewardCoins,
          rewardItemId: offer.rewardItemId,
        },
        include: OFFER_INCLUDE,
      });

      return {
        purchase,
        coinsBalance: updatedStats.coins.toString(),
        itemGranted,
      };
    });

    await this.redis.del(CACHE_KEYS.me(userId));

    const entity = mapPaymentPurchase(result.purchase, result.coinsBalance);
    const itemNote = entity.rewardItem
      ? ` Предмет: ${entity.rewardItem.name}${result.itemGranted ? '' : ' (уже был)'}.`
      : '';

    await this.notifications.create(userId, {
      type: 'PAYMENT',
      title: 'Покупка оформлена',
      message: `${entity.offerName}: начислено ${entity.rewardCoins} монет.${itemNote}`,
      link: '/shop',
    });

    return entity;
  }

  private assertOfferConfig(offer: PaymentOffer): void {
    if (offer.priceCents !== null && offer.priceCoins !== null) {
      throw new BadRequestException(PAYMENT_MESSAGES.INVALID_PRICE);
    }

    if (offer.rewardCoins <= 0 && !offer.rewardItemId) {
      throw new BadRequestException(PAYMENT_MESSAGES.INVALID_REWARD);
    }

    if (offer.type === 'COIN_PACK') {
      if (offer.priceCents === null || offer.priceCoins !== null) {
        throw new BadRequestException(PAYMENT_MESSAGES.INVALID_COIN_PACK);
      }

      return;
    }

    if (offer.type === 'COIN_PURCHASE') {
      if (offer.priceCoins === null || offer.priceCents !== null) {
        throw new BadRequestException(PAYMENT_MESSAGES.INVALID_COIN_PURCHASE);
      }

      return;
    }

    if (offer.priceCents === null && offer.priceCoins === null) {
      throw new BadRequestException(PAYMENT_MESSAGES.INVALID_PRICE);
    }
  }
}
