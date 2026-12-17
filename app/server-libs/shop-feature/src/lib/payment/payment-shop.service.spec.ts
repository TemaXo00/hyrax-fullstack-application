import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CACHE_KEYS } from '@org/redis';
import { PAYMENT_MESSAGES, PET_MESSAGES } from '@org/validation-messages';

import { PaymentShopService } from './payment-shop.service';

import type { DatabaseService } from '@org/database';
import type { RedisService } from '@org/redis';

const NOW = new Date('2026-12-14T10:00:00.000Z');
const USER_ID = 'user-1';

interface CosmeticRecord {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageId: string | null;
  isActive: boolean;
  slot: string;
  rarity: string;
  createdAt: Date;
  updatedAt: Date;
}

interface OfferRecord {
  id: string;
  type: 'COIN_PACK' | 'LOOT_BOX' | 'COIN_PURCHASE';
  name: string;
  description: string | null;
  imageId: string | null;
  priceCents: number | null;
  priceCoins: number | null;
  rewardCoins: number;
  rewardItemId: string | null;
  rewardItem: CosmeticRecord | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

function buildCosmetic(
  overrides: Partial<CosmeticRecord> = {},
): CosmeticRecord {
  return {
    id: 'cosmetic-1',
    name: 'Кепка',
    description: 'Простая кепка',
    price: 100,
    imageId: null,
    isActive: true,
    slot: 'HAT',
    rarity: 'COMMON',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function buildOffer(overrides: Partial<OfferRecord> = {}): OfferRecord {
  return {
    id: 'offer-1',
    type: 'COIN_PACK',
    name: '500 монет',
    description: null,
    imageId: null,
    priceCents: 300,
    priceCoins: null,
    rewardCoins: 500,
    rewardItemId: null,
    rewardItem: null,
    isActive: true,
    sortOrder: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

const stats = {
  id: 'stats-1',
  playerId: USER_ID,
  coins: 1000n,
  totalCoinsEarned: 2000n,
  totalClicks: 50n,
  totalFeeds: 5n,
  streak: 2,
  clickPower: 1,
  autoIncome: 0,
  lastSyncAt: NOW,
  createdAt: NOW,
  updatedAt: NOW,
};

function createTx(): {
  paymentOffer: { findUnique: jest.Mock };
  playerStatistic: { findUnique: jest.Mock; update: jest.Mock };
  cosmeticInventory: { findUnique: jest.Mock; create: jest.Mock };
  paymentPurchase: { create: jest.Mock };
} {
  return {
    paymentOffer: { findUnique: jest.fn() },
    playerStatistic: { findUnique: jest.fn(), update: jest.fn() },
    cosmeticInventory: { findUnique: jest.fn(), create: jest.fn() },
    paymentPurchase: { create: jest.fn() },
  };
}

function setup(): {
  service: PaymentShopService;
  db: {
    paymentOffer: { findMany: jest.Mock };
    $transaction: jest.Mock;
  };
  tx: ReturnType<typeof createTx>;
  redis: { del: jest.Mock };
  notifications: { create: jest.Mock };
} {
  const tx = createTx();
  const db = {
    paymentOffer: { findMany: jest.fn() },
    $transaction: jest.fn(
      async (callback: (client: typeof tx) => Promise<unknown>) =>
        await callback(tx),
    ),
  };
  const redis = { del: jest.fn().mockResolvedValue(undefined) };
  const notifications = { create: jest.fn().mockResolvedValue({}) };
  const service = new PaymentShopService(
    db as unknown as DatabaseService,
    redis as unknown as RedisService,
    notifications as never,
  );

  return { service, db, tx, redis, notifications };
}

describe('PaymentShopService', () => {
  describe('getOffers', () => {
    it('returns only active offers sorted for the catalog', async () => {
      const { service, db } = setup();

      db.paymentOffer.findMany.mockResolvedValue([
        buildOffer({ rewardItem: buildCosmetic(), rewardItemId: 'cosmetic-1' }),
      ]);

      const result = await service.getOffers();

      expect(db.paymentOffer.findMany).toHaveBeenCalledWith({
        where: { isActive: true },
        include: { rewardItem: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      expect(result[0]).toMatchObject({
        id: 'offer-1',
        typeLabel: 'Монеты за валюту',
        rewardItem: { id: 'cosmetic-1', name: 'Кепка' },
      });
    });
  });

  describe('purchase', () => {
    it('awards a coin pack, stores the purchase and notifies the user', async () => {
      const { service, tx, redis, notifications } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(buildOffer());
      tx.playerStatistic.findUnique.mockResolvedValue(stats);
      tx.playerStatistic.update.mockResolvedValue({
        ...stats,
        coins: 1500n,
      });
      tx.paymentPurchase.create.mockResolvedValue({
        id: 'purchase-1',
        userId: USER_ID,
        offerId: 'offer-1',
        offerName: '500 монет',
        offerType: 'COIN_PACK',
        spentCents: 300,
        spentCoins: null,
        rewardCoins: 500,
        rewardItemId: null,
        rewardItem: null,
        createdAt: NOW,
      });

      const result = await service.purchase(USER_ID, 'offer-1');

      expect(tx.playerStatistic.update).toHaveBeenCalledWith({
        where: { id: stats.id },
        data: { coins: { increment: 500n } },
      });
      expect(tx.paymentPurchase.create).toHaveBeenCalledWith({
        data: {
          userId: USER_ID,
          offerId: 'offer-1',
          offerName: '500 монет',
          offerType: 'COIN_PACK',
          spentCents: 300,
          spentCoins: null,
          rewardCoins: 500,
          rewardItemId: null,
        },
        include: { rewardItem: true },
      });
      expect(redis.del).toHaveBeenCalledWith(CACHE_KEYS.me(USER_ID));
      expect(notifications.create).toHaveBeenCalledWith(
        USER_ID,
        expect.objectContaining({
          type: 'PAYMENT',
          title: 'Покупка оформлена',
          link: '/shop',
        }),
      );
      expect(result).toMatchObject({
        offerName: '500 монет',
        offerTypeLabel: 'Монеты за валюту',
        coinsBalance: '1500',
        rewardCoins: 500,
      });
    });

    it('spends coins for a coin purchase and grants the reward item', async () => {
      const { service, tx } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(
        buildOffer({
          type: 'COIN_PURCHASE',
          name: 'Кепка за монеты',
          priceCents: null,
          priceCoins: 200,
          rewardCoins: 50,
          rewardItemId: 'cosmetic-1',
          rewardItem: buildCosmetic(),
        }),
      );
      tx.playerStatistic.findUnique.mockResolvedValue(stats);
      tx.cosmeticInventory.findUnique.mockResolvedValue(null);
      tx.playerStatistic.update.mockResolvedValue({
        ...stats,
        coins: 850n,
      });
      tx.paymentPurchase.create.mockResolvedValue({
        id: 'purchase-1',
        userId: USER_ID,
        offerId: 'offer-1',
        offerName: 'Кепка за монеты',
        offerType: 'COIN_PURCHASE',
        spentCents: null,
        spentCoins: 200,
        rewardCoins: 50,
        rewardItemId: 'cosmetic-1',
        rewardItem: buildCosmetic(),
        createdAt: NOW,
      });

      const result = await service.purchase(USER_ID, 'offer-1');

      expect(tx.cosmeticInventory.create).toHaveBeenCalledWith({
        data: {
          userId: USER_ID,
          cosmeticId: 'cosmetic-1',
          isEquipped: false,
        },
      });
      expect(tx.playerStatistic.update).toHaveBeenCalledWith({
        where: { id: stats.id },
        data: { coins: { decrement: 150n } },
      });
      expect(result.rewardItem?.name).toBe('Кепка');
      expect(result.spentCoins).toBe(200);
    });

    it('does not duplicate an item the user already owns', async () => {
      const { service, tx, notifications } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(
        buildOffer({
          type: 'LOOT_BOX',
          priceCents: null,
          priceCoins: 100,
          rewardCoins: 0,
          rewardItemId: 'cosmetic-1',
          rewardItem: buildCosmetic(),
        }),
      );
      tx.playerStatistic.findUnique.mockResolvedValue(stats);
      tx.cosmeticInventory.findUnique.mockResolvedValue({ id: 'inventory-1' });
      tx.playerStatistic.update.mockResolvedValue({
        ...stats,
        coins: 900n,
      });
      tx.paymentPurchase.create.mockResolvedValue({
        id: 'purchase-1',
        userId: USER_ID,
        offerId: 'offer-1',
        offerName: '500 монет',
        offerType: 'LOOT_BOX',
        spentCents: null,
        spentCoins: 100,
        rewardCoins: 0,
        rewardItemId: 'cosmetic-1',
        rewardItem: buildCosmetic(),
        createdAt: NOW,
      });

      await service.purchase(USER_ID, 'offer-1');

      expect(tx.cosmeticInventory.create).not.toHaveBeenCalled();
      expect(notifications.create).toHaveBeenCalledWith(
        USER_ID,
        expect.objectContaining({
          message: expect.stringContaining('(уже был)'),
        }),
      );
    });

    it('throws when the offer does not exist', async () => {
      const { service, tx } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(null);

      await expect(service.purchase(USER_ID, 'missing')).rejects.toThrow(
        new NotFoundException(PAYMENT_MESSAGES.OFFER_NOT_FOUND),
      );
    });

    it('throws when the offer is inactive', async () => {
      const { service, tx } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(
        buildOffer({ isActive: false }),
      );

      await expect(service.purchase(USER_ID, 'offer-1')).rejects.toThrow(
        new BadRequestException(PAYMENT_MESSAGES.OFFER_INACTIVE),
      );
    });

    it('throws when the player statistics are missing', async () => {
      const { service, tx } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(buildOffer());
      tx.playerStatistic.findUnique.mockResolvedValue(null);

      await expect(service.purchase(USER_ID, 'offer-1')).rejects.toThrow(
        new NotFoundException(PET_MESSAGES.STATISTICS_NOT_FOUND),
      );
    });

    it('throws when the balance is too low', async () => {
      const { service, tx } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(
        buildOffer({
          type: 'COIN_PURCHASE',
          priceCents: null,
          priceCoins: 5000,
        }),
      );
      tx.playerStatistic.findUnique.mockResolvedValue(stats);

      await expect(service.purchase(USER_ID, 'offer-1')).rejects.toThrow(
        new BadRequestException(
          PAYMENT_MESSAGES.INSUFFICIENT_COINS(5000, '1000'),
        ),
      );
    });

    it.each([
      {
        title: 'a coin pack priced in coins',
        offer: buildOffer({ priceCents: null, priceCoins: 100 }),
        message: PAYMENT_MESSAGES.INVALID_COIN_PACK,
      },
      {
        title: 'a coin purchase priced in cents',
        offer: buildOffer({
          type: 'COIN_PURCHASE',
          priceCents: 300,
          priceCoins: null,
        }),
        message: PAYMENT_MESSAGES.INVALID_COIN_PURCHASE,
      },
      {
        title: 'an offer without a reward',
        offer: buildOffer({ rewardCoins: 0 }),
        message: PAYMENT_MESSAGES.INVALID_REWARD,
      },
      {
        title: 'a loot box without any price',
        offer: buildOffer({
          type: 'LOOT_BOX',
          priceCents: null,
          priceCoins: null,
        }),
        message: PAYMENT_MESSAGES.INVALID_PRICE,
      },
    ])('rejects $title', async ({ offer, message }) => {
      const { service, tx } = setup();

      tx.paymentOffer.findUnique.mockResolvedValue(offer);

      await expect(service.purchase(USER_ID, 'offer-1')).rejects.toThrow(
        new BadRequestException(message),
      );
    });
  });
});
