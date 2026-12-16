import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getApiErrorMessage } from '../http';
import { getPaymentOffers, purchasePaymentOffer } from '../payment.api';
import { usePaymentStore } from './payment.store';
import { useUiStore } from './ui.store';

vi.mock('../payment.api', () => ({
  getPaymentOffers: vi.fn(),
  purchasePaymentOffer: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedList = vi.mocked(getPaymentOffers);
const mockedBuy = vi.mocked(purchasePaymentOffer);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const offers = [
  {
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
  },
  {
    id: 'offer-2',
    type: 'LOOT_BOX',
    typeLabel: 'Бокс с наградами',
    name: 'Большой бокс',
    description: null,
    imageId: null,
    priceCents: null,
    priceCoins: 200,
    rewardCoins: 300,
    rewardItemId: 'cosmetic-1',
    rewardItem: null,
    isActive: true,
    sortOrder: 1,
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
] as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue(offers);
  mockedBuy.mockResolvedValue({
    id: 'purchase-1',
    offerName: '500 монет',
    rewardCoins: 500,
  } as never);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('payment store', () => {
  it('loads offers and derives the available types', async () => {
    const store = usePaymentStore();

    await store.load();

    expect(store.offers).toEqual(offers);
    expect(store.types).toEqual(['COIN_PACK', 'LOOT_BOX']);
    expect(store.visibleOffers).toHaveLength(2);
    expect(store.loading).toBe(false);
  });

  it('filters offers by the active type', async () => {
    const store = usePaymentStore();

    await store.load();
    store.setActiveType('COIN_PACK');

    expect(store.visibleOffers).toHaveLength(1);
    expect(store.visibleOffers[0]?.id).toBe('offer-1');

    store.setActiveType(null);

    expect(store.visibleOffers).toHaveLength(2);
  });

  it('purchases an offer and notifies the user', async () => {
    const store = usePaymentStore();

    const result = await store.purchase('offer-1');

    expect(result?.rewardCoins).toBe(500);
    expect(store.busyId).toBeNull();
    expect(mockedBuy).toHaveBeenCalledWith('offer-1');
    expect(useUiStore().alerts.at(-1)?.message).toContain('500 монет');
  });

  it('reports purchase failures and resets', async () => {
    mockedBuy.mockRejectedValue(new Error('offline'));

    const store = usePaymentStore();

    await expect(store.purchase('offer-1')).resolves.toBeNull();

    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');

    await store.load();
    store.reset();

    expect(store.offers).toEqual([]);
    expect(store.activeType).toBeNull();
  });
});
