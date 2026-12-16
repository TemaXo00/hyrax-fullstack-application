import { getAdminCosmetics } from '@org/api-client';
import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AdminPaymentPage from './AdminPaymentPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useAdminPaymentStore: () => mocks.store,
    getAdminCosmetics: vi.fn(),
  };
});

const mockedCosmetics = vi.mocked(getAdminCosmetics);

const offer = {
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
};

function createStore() {
  return {
    items: ref([offer]),
    loading: ref(false),
    saving: ref(false),
    load: vi.fn(),
    create: vi.fn().mockResolvedValue(offer),
    update: vi.fn().mockResolvedValue(offer),
    remove: vi.fn().mockResolvedValue(true),
  };
}

function store() {
  return mocks.store as {
    items: { value: (typeof offer)[] };
    loading: { value: boolean };
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    load: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
  mockedCosmetics.mockResolvedValue({
    cosmetics: [{ id: 'cosmetic-1', name: 'Кепка' }],
    pagination: {
      page: 1,
      limit: 100,
      total: 1,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
  } as never);
  document.body.innerHTML = '';
});

function mountPage() {
  return mount(AdminPaymentPage, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

function dialog() {
  const element = document.body.querySelector('[role="dialog"]');

  if (!element) {
    throw new Error('dialog is not rendered');
  }

  return element;
}

function submitDialog(): void {
  const submit = [...dialog().querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === 'Сохранить',
  );

  submit?.click();
}

describe('AdminPaymentPage', () => {
  it('loads offers and cosmetics and renders the list', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(store().load).toHaveBeenCalledTimes(1);
    expect(mockedCosmetics).toHaveBeenCalledWith({ page: 1, limit: 100 });
    expect(wrapper.text()).toContain('500 монет');
    expect(wrapper.text()).toContain('Монеты за валюту');
    expect(wrapper.text()).toContain('Быстрый старт');
    expect(wrapper.text()).toContain('Активно');
    expect(wrapper.text()).toContain('+500 монет');
  });

  it('creates a new offer', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Создать')
      ?.trigger('click');
    await flushPromises();

    const name = dialog().querySelector('input');

    if (!name) {
      throw new Error('name input is not rendered');
    }

    (name as HTMLInputElement).value = 'Стартовый набор';
    name.dispatchEvent(new Event('input'));

    submitDialog();
    await flushPromises();

    expect(store().create).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'COIN_PACK',
        name: 'Стартовый набор',
      }),
    );
  });

  it('edits an existing offer', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Изменить')
      ?.trigger('click');
    await flushPromises();

    const name = dialog().querySelector('input');

    if (!name) {
      throw new Error('name input is not rendered');
    }

    (name as HTMLInputElement).value = 'Обновлённый набор';
    name.dispatchEvent(new Event('input'));

    submitDialog();
    await flushPromises();

    expect(store().update).toHaveBeenCalledWith(
      'offer-1',
      expect.objectContaining({ name: 'Обновлённый набор' }),
    );
  });

  it('deletes an offer after confirmation', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Удалить')
      ?.trigger('click');
    await flushPromises();

    const confirm = [...dialog().querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Удалить',
    );

    confirm?.click();
    await flushPromises();

    expect(store().remove).toHaveBeenCalledWith('offer-1');
  });

  it('renders the empty state', async () => {
    mocks.store = { ...createStore(), items: ref([]) };

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Предложений пока нет');
  });

  it('renders a loading skeleton', () => {
    mocks.store = {
      ...createStore(),
      items: ref([]),
      loading: ref(true),
    };

    const wrapper = mountPage();

    expect(wrapper.findAll('.animate-pulse')).toHaveLength(4);
  });
});
