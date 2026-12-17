import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getApiErrorMessage } from '../http';
import {
  createAdminPaymentOffer,
  deleteAdminPaymentOffer,
  getAdminPaymentOffers,
  updateAdminPaymentOffer,
} from '../payment.api';
import { useAdminPaymentStore } from './admin-payment.store';
import { useUiStore } from './ui.store';

vi.mock('../payment.api', () => ({
  getAdminPaymentOffers: vi.fn(),
  createAdminPaymentOffer: vi.fn(),
  updateAdminPaymentOffer: vi.fn(),
  deleteAdminPaymentOffer: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedList = vi.mocked(getAdminPaymentOffers);
const mockedCreate = vi.mocked(createAdminPaymentOffer);
const mockedUpdate = vi.mocked(updateAdminPaymentOffer);
const mockedDelete = vi.mocked(deleteAdminPaymentOffer);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const offer = {
  id: 'offer-1',
  type: 'COIN_PACK',
  typeLabel: 'Монеты за валюту',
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
  createdAt: '2026-12-14T10:00:00.000Z',
  updatedAt: '2026-12-14T10:00:00.000Z',
} as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue([offer]);
  mockedCreate.mockResolvedValue(offer);
  mockedUpdate.mockResolvedValue(offer);
  mockedDelete.mockResolvedValue(undefined);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('admin payment store', () => {
  it('loads admin offers', async () => {
    const store = useAdminPaymentStore();

    await store.load();

    expect(store.items).toEqual([offer]);
    expect(store.loading).toBe(false);
  });

  it('creates an offer and reloads the list', async () => {
    const store = useAdminPaymentStore();
    const input = {
      type: 'COIN_PACK' as const,
      name: 'Новый набор',
      priceCents: 300,
      rewardCoins: 500,
    };

    await expect(store.create(input)).resolves.toEqual(offer);

    expect(mockedCreate).toHaveBeenCalledWith(input);
    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('создано');
    expect(store.saving).toBe(false);
  });

  it('updates and deletes an offer', async () => {
    const store = useAdminPaymentStore();

    await expect(
      store.update('offer-1', { name: 'Обновлён' }),
    ).resolves.toEqual(offer);
    expect(mockedUpdate).toHaveBeenCalledWith('offer-1', {
      name: 'Обновлён',
    });

    await expect(store.remove('offer-1')).resolves.toBe(true);
    expect(mockedDelete).toHaveBeenCalledWith('offer-1');
    expect(mockedList).toHaveBeenCalledTimes(2);
  });

  it('reports failures and resets', async () => {
    mockedCreate.mockRejectedValue(new Error('offline'));

    const store = useAdminPaymentStore();

    await expect(
      store.create({ type: 'COIN_PACK', name: 'Набор' }),
    ).resolves.toBeNull();
    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');

    await store.load();
    store.reset();

    expect(store.items).toEqual([]);
  });
});
