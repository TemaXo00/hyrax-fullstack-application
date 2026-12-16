import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import PaymentCatalog from './PaymentCatalog.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    usePaymentStore: () => mocks.store,
  };
});

const offers = [
  {
    id: 'offer-1',
    type: 'COIN_PACK',
    typeLabel: 'Монеты за валюту',
    name: '500 монет',
    description: 'Быстрый старт',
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
    rewardItem: { id: 'cosmetic-1', name: 'Кепка' },
    isActive: true,
    sortOrder: 1,
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
];

function createStore() {
  return {
    offers: ref(offers),
    visibleOffers: ref(offers),
    loading: ref(false),
    busyId: ref<string | null>(null),
    activeType: ref<string | null>(null),
    load: vi.fn(),
    purchase: vi.fn().mockResolvedValue({ rewardCoins: 500 }),
    setActiveType: vi.fn(),
  };
}

function store() {
  return mocks.store as {
    offers: { value: typeof offers };
    visibleOffers: { value: typeof offers };
    loading: { value: boolean };
    busyId: { value: string | null };
    load: ReturnType<typeof vi.fn>;
    purchase: ReturnType<typeof vi.fn>;
    setActiveType: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
});

describe('PaymentCatalog', () => {
  it('loads the offers and renders prices and rewards', async () => {
    const wrapper = mount(PaymentCatalog);
    await flushPromises();

    expect(store().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('500 монет');
    expect(wrapper.text()).toContain('3 ₽');
    expect(wrapper.text()).toContain('+500 монет');
    expect(wrapper.text()).toContain('Большой бокс');
    expect(wrapper.text()).toContain('200 монет');
    expect(wrapper.text()).toContain('+300 монет');
    expect(wrapper.text()).toContain('Кепка');
  });

  it('renders the available type filters and applies one', async () => {
    const wrapper = mount(PaymentCatalog);

    expect(wrapper.text()).toContain('Монеты за валюту');
    expect(wrapper.text()).toContain('Бокс с наградами');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Бокс с наградами')
      ?.trigger('click');

    expect(store().setActiveType).toHaveBeenCalledWith('LOOT_BOX');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Все')
      ?.trigger('click');

    expect(store().setActiveType).toHaveBeenCalledWith(null);
  });

  it('purchases an offer', async () => {
    const wrapper = mount(PaymentCatalog);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Купить')
      ?.trigger('click');

    expect(store().purchase).toHaveBeenCalledWith('offer-1');
  });

  it('shows a busy state for the purchased offer', () => {
    store().busyId.value = 'offer-1';

    const wrapper = mount(PaymentCatalog);
    const buy = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Купить');

    expect(buy?.attributes('disabled')).toBeDefined();
  });

  it('renders the empty state', () => {
    mocks.store = {
      ...createStore(),
      visibleOffers: ref([]),
      offers: ref([]),
    };

    const wrapper = mount(PaymentCatalog);

    expect(wrapper.text()).toContain('Пока нет предложений');
  });

  it('renders a loading skeleton', () => {
    mocks.store = {
      ...createStore(),
      visibleOffers: ref([]),
      offers: ref([]),
      loading: ref(true),
    };

    const wrapper = mount(PaymentCatalog);

    expect(wrapper.findAll('.animate-pulse')).toHaveLength(3);
  });
});
