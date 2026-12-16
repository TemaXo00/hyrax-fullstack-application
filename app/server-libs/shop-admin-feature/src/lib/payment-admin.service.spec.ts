import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ADMIN_LOG_ACTIONS } from '@org/types';
import { PAYMENT_MESSAGES } from '@org/validation-messages';

import { PaymentAdminService } from './payment-admin.service';

import type { DatabaseService } from '@org/database';

const NOW = new Date('2026-12-14T10:00:00.000Z');
const ADMIN_ID = 'admin-1';
const OFFER_ID = 'offer-1';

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
  rewardItem: null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

function buildOffer(overrides: Partial<OfferRecord> = {}): OfferRecord {
  return {
    id: OFFER_ID,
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

function setup(): {
  service: PaymentAdminService;
  db: {
    paymentOffer: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    cosmetic: { findUnique: jest.Mock };
    adminLog: { create: jest.Mock };
  };
} {
  const db = {
    paymentOffer: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    cosmetic: { findUnique: jest.fn() },
    adminLog: { create: jest.fn() },
  };
  const service = new PaymentAdminService(db as unknown as DatabaseService);

  return { service, db };
}

describe('PaymentAdminService', () => {
  describe('getOffers', () => {
    it('loads every offer including inactive ones', async () => {
      const { service, db } = setup();

      db.paymentOffer.findMany.mockResolvedValue([
        buildOffer({ isActive: false }),
      ]);

      const result = await service.getOffers();

      expect(db.paymentOffer.findMany).toHaveBeenCalledWith({
        include: { rewardItem: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
      expect(result[0]).toMatchObject({
        id: OFFER_ID,
        typeLabel: 'Монеты за валюту',
        isActive: false,
      });
    });
  });

  describe('createOffer', () => {
    it('creates a coin pack and writes the admin log', async () => {
      const { service, db } = setup();

      db.paymentOffer.create.mockResolvedValue(buildOffer());

      const result = await service.createOffer(ADMIN_ID, {
        type: 'COIN_PACK',
        name: '  500 монет  ',
        description: '  Быстрый старт  ',
        priceCents: 300,
        rewardCoins: 500,
      });

      expect(db.paymentOffer.create).toHaveBeenCalledWith({
        data: {
          type: 'COIN_PACK',
          name: '500 монет',
          description: 'Быстрый старт',
          imageId: null,
          priceCents: 300,
          priceCoins: null,
          rewardCoins: 500,
          rewardItemId: null,
          isActive: true,
          sortOrder: 0,
        },
        include: { rewardItem: true },
      });
      expect(db.adminLog.create).toHaveBeenCalledWith({
        data: {
          adminId: ADMIN_ID,
          action: ADMIN_LOG_ACTIONS.PAYMENT_OFFER_CREATED,
          details: { offerId: OFFER_ID },
        },
      });
      expect(result.name).toBe('500 монет');
    });

    it('validates the reward item', async () => {
      const { service, db } = setup();

      db.cosmetic.findUnique.mockResolvedValue(null);

      await expect(
        service.createOffer(ADMIN_ID, {
          type: 'LOOT_BOX',
          name: 'Бокс',
          priceCoins: 100,
          rewardItemId: 'missing',
        }),
      ).rejects.toThrow(
        new NotFoundException(PAYMENT_MESSAGES.REWARD_ITEM_NOT_FOUND),
      );
      expect(db.paymentOffer.create).not.toHaveBeenCalled();
    });

    it.each([
      {
        title: 'two prices at once',
        input: {
          type: 'COIN_PACK' as const,
          name: 'Набор',
          priceCents: 300,
          priceCoins: 100,
          rewardCoins: 500,
        },
        message: PAYMENT_MESSAGES.INVALID_PRICE,
      },
      {
        title: 'an empty reward',
        input: {
          type: 'LOOT_BOX' as const,
          name: 'Бокс',
          priceCoins: 100,
          rewardCoins: 0,
        },
        message: PAYMENT_MESSAGES.INVALID_REWARD,
      },
      {
        title: 'a coin pack without a real price',
        input: {
          type: 'COIN_PACK' as const,
          name: 'Набор',
          priceCoins: 100,
          rewardCoins: 500,
        },
        message: PAYMENT_MESSAGES.INVALID_COIN_PACK,
      },
      {
        title: 'a coin purchase without a coin price',
        input: {
          type: 'COIN_PURCHASE' as const,
          name: 'Предмет',
          priceCents: 300,
          rewardCoins: 500,
        },
        message: PAYMENT_MESSAGES.INVALID_COIN_PURCHASE,
      },
    ])('rejects $title', async ({ input, message }) => {
      const { service, db } = setup();

      await expect(service.createOffer(ADMIN_ID, input)).rejects.toThrow(
        new BadRequestException(message),
      );
      expect(db.paymentOffer.create).not.toHaveBeenCalled();
    });
  });

  describe('updateOffer', () => {
    it('merges the existing price config and logs the change', async () => {
      const { service, db } = setup();

      db.paymentOffer.findUnique.mockResolvedValue(buildOffer());
      db.paymentOffer.update.mockResolvedValue(
        buildOffer({ name: 'Новый набор' }),
      );

      const result = await service.updateOffer(ADMIN_ID, OFFER_ID, {
        name: '  Новый набор  ',
      });

      expect(db.paymentOffer.update).toHaveBeenCalledWith({
        where: { id: OFFER_ID },
        data: {
          type: 'COIN_PACK',
          priceCents: 300,
          priceCoins: null,
          rewardCoins: 500,
          rewardItemId: null,
          name: 'Новый набор',
        },
        include: { rewardItem: true },
      });
      expect(db.adminLog.create).toHaveBeenCalledWith({
        data: {
          adminId: ADMIN_ID,
          action: ADMIN_LOG_ACTIONS.PAYMENT_OFFER_UPDATED,
          details: { offerId: OFFER_ID },
        },
      });
      expect(result.name).toBe('Новый набор');
    });

    it('applies every optional field when provided', async () => {
      const { service, db } = setup();

      db.paymentOffer.findUnique.mockResolvedValue(buildOffer());
      db.paymentOffer.update.mockResolvedValue(
        buildOffer({ description: null, isActive: false, sortOrder: 5 }),
      );
      db.cosmetic.findUnique.mockResolvedValue({ id: 'cosmetic-1' });

      await service.updateOffer(ADMIN_ID, OFFER_ID, {
        description: '   ',
        imageId: null,
        rewardItemId: 'cosmetic-1',
        isActive: false,
        sortOrder: 5,
      });

      expect(db.paymentOffer.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            description: null,
            imageId: null,
            rewardItemId: 'cosmetic-1',
            isActive: false,
            sortOrder: 5,
          }),
        }),
      );
    });

    it('throws when the offer does not exist', async () => {
      const { service, db } = setup();

      db.paymentOffer.findUnique.mockResolvedValue(null);

      await expect(
        service.updateOffer(ADMIN_ID, OFFER_ID, { name: 'Новое' }),
      ).rejects.toThrow(
        new NotFoundException(PAYMENT_MESSAGES.OFFER_NOT_FOUND),
      );
    });

    it('rejects a price change that breaks the offer type', async () => {
      const { service, db } = setup();

      db.paymentOffer.findUnique.mockResolvedValue(buildOffer());

      await expect(
        service.updateOffer(ADMIN_ID, OFFER_ID, { priceCoins: 100 }),
      ).rejects.toThrow(
        new BadRequestException(PAYMENT_MESSAGES.INVALID_PRICE),
      );
      expect(db.paymentOffer.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteOffer', () => {
    it('deletes the offer and logs the change', async () => {
      const { service, db } = setup();

      db.paymentOffer.findUnique.mockResolvedValue(buildOffer());
      db.paymentOffer.delete.mockResolvedValue(buildOffer());

      await service.deleteOffer(ADMIN_ID, OFFER_ID);

      expect(db.paymentOffer.delete).toHaveBeenCalledWith({
        where: { id: OFFER_ID },
      });
      expect(db.adminLog.create).toHaveBeenCalledWith({
        data: {
          adminId: ADMIN_ID,
          action: ADMIN_LOG_ACTIONS.PAYMENT_OFFER_DELETED,
          details: { offerId: OFFER_ID },
        },
      });
    });

    it('rejects deleting a missing offer', async () => {
      const { service, db } = setup();

      db.paymentOffer.findUnique.mockResolvedValue(null);

      await expect(service.deleteOffer(ADMIN_ID, OFFER_ID)).rejects.toThrow(
        NotFoundException,
      );
      expect(db.paymentOffer.delete).not.toHaveBeenCalled();
    });
  });
});
