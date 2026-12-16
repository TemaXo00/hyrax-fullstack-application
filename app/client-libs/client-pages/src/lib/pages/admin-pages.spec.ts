import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';

import AdminDailyRewardsPage from './AdminDailyRewardsPage.vue';
import AdminPetsPage from './AdminPetsPage.vue';
import AdminShopPage from './AdminShopPage.vue';

const mocks = vi.hoisted(() => ({
  food: null as null | Record<string, unknown>,
  cosmetic: null as null | Record<string, unknown>,
  upgrade: null as null | Record<string, unknown>,
  daily: null as null | Record<string, unknown>,
  pets: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async () => {
  const { ref } = await import('vue');

  const catalog = () => ({
    items: ref([]),
    pagination: ref(null),
    page: ref(1),
    loading: ref(false),
    saving: ref(false),
    load: vi.fn(),
    loadOptions: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    setPage: vi.fn(),
    setSearch: vi.fn(),
    reset: vi.fn(),
  });

  mocks.food = catalog();
  mocks.cosmetic = catalog();
  mocks.upgrade = catalog();

  mocks.daily = {
    rewards: ref([]),
    cosmetics: ref([]),
    loading: ref(false),
    saving: ref(false),
    load: vi.fn(),
    loadCosmetics: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    reset: vi.fn(),
  };

  mocks.pets = {
    items: ref([]),
    pagination: ref(null),
    page: ref(1),
    search: ref(''),
    minLevel: ref(null),
    maxLevel: ref(null),
    loading: ref(false),
    saving: ref(false),
    load: vi.fn(),
    updatePet: vi.fn(),
    updateStatistics: vi.fn(),
    setPage: vi.fn(),
    setSearch: vi.fn(),
    setMinLevel: vi.fn(),
    setMaxLevel: vi.fn(),
    setFilters: vi.fn(),
    reset: vi.fn(),
  };

  return {
    useAdminFoodStore: () => mocks.food,
    useAdminCosmeticStore: () => mocks.cosmetic,
    useAdminUpgradeStore: () => mocks.upgrade,
    useAdminDailyRewardsStore: () => mocks.daily,
    useAdminPetsStore: () => mocks.pets,
  };
});

const ModalDialogStub = defineComponent({
  name: 'ModalDialog',
  props: {
    open: Boolean,
    title: String,
    description: String,
  },
  emits: ['close'],
  setup(props, { slots }) {
    return () =>
      props.open
        ? h('section', { class: 'modal' }, [
            h('h2', props.title),
            ...(slots.default?.() ?? []),
          ])
        : null;
  },
});

const stubs = { ModalDialog: ModalDialogStub };

interface CatalogMock {
  items: { value: unknown[] };
  pagination: { value: unknown };
  page: { value: number };
  loading: { value: boolean };
  saving: { value: boolean };
  load: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
  setPage: ReturnType<typeof vi.fn>;
  setSearch: ReturnType<typeof vi.fn>;
}

interface DailyMock {
  rewards: { value: unknown[] };
  cosmetics: { value: unknown[] };
  loading: { value: boolean };
  saving: { value: boolean };
  load: ReturnType<typeof vi.fn>;
  loadCosmetics: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
}

interface PetsMock {
  items: { value: unknown[] };
  pagination: { value: unknown };
  page: { value: number };
  loading: { value: boolean };
  saving: { value: boolean };
  load: ReturnType<typeof vi.fn>;
  updatePet: ReturnType<typeof vi.fn>;
  updateStatistics: ReturnType<typeof vi.fn>;
  setFilters: ReturnType<typeof vi.fn>;
}

function foodStore(): CatalogMock {
  return mocks.food as unknown as CatalogMock;
}

function cosmeticStore(): CatalogMock {
  return mocks.cosmetic as unknown as CatalogMock;
}

function upgradeStore(): CatalogMock {
  return mocks.upgrade as unknown as CatalogMock;
}

function dailyStore(): DailyMock {
  return mocks.daily as unknown as DailyMock;
}

function petsStore(): PetsMock {
  return mocks.pets as unknown as PetsMock;
}

function resetCatalog(store: CatalogMock): void {
  store.items.value = [];
  store.pagination.value = null;
  store.page.value = 1;
  store.loading.value = false;
  store.saving.value = false;
}

beforeEach(() => {
  vi.clearAllMocks();

  resetCatalog(foodStore());
  resetCatalog(cosmeticStore());
  resetCatalog(upgradeStore());

  dailyStore().rewards.value = [];
  dailyStore().cosmetics.value = [];
  dailyStore().loading.value = false;
  dailyStore().saving.value = false;

  petsStore().items.value = [];
  petsStore().pagination.value = null;
  petsStore().page.value = 1;
  petsStore().loading.value = false;
  petsStore().saving.value = false;
});

const foodItem = {
  id: 'food-1',
  name: 'Морковка',
  description: 'Сладкая',
  price: 10,
  imageId: null,
  isActive: true,
  hungerRestore: 20,
  moodBonus: 5,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const cosmeticItem = {
  id: 'cosmetic-1',
  name: 'Кепка',
  description: null,
  price: 100,
  imageId: null,
  isActive: true,
  slot: 'HAT',
  slotLabel: 'Головной убор',
  rarity: 'COMMON',
  rarityLabel: 'Обычная',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const upgradeItem = {
  id: 'upgrade-1',
  name: 'Лапа',
  description: null,
  imageId: null,
  effectType: 'CLICK_POWER',
  effectTypeLabel: 'Сила клика',
  effectValue: 1,
  basePrice: 100,
  priceMultiplier: '1.5',
  maxLevel: 10,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const rewardItem = {
  id: 'reward-1',
  dayNumber: 3,
  rewardCoins: 70,
  rewardItem: cosmeticItem,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const petItem = {
  id: 'pet-1',
  name: 'Авава',
  level: 4,
  xp: 60,
  xpToNextLevel: 250,
  hunger: 80,
  mood: 90,
  moodStatus: 'HAPPY',
  moodStatusLabel: 'Счастлив',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  owner: {
    id: 'user-1',
    nickname: 'Alina',
    role: 'PLAYER',
    roleLabel: 'Игрок',
    isBlocked: false,
  },
  statistics: {
    id: 'stat-1',
    coins: '120',
    totalCoinsEarned: '400',
    totalClicks: '40',
    totalFeeds: '5',
    streak: 3,
    clickPower: 2,
    autoIncome: 1,
    lastSyncAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
};

describe('AdminShopPage', () => {
  function mountPage() {
    return mount(AdminShopPage, { global: { stubs } });
  }

  it('loads the active catalog and switches tabs', async () => {
    const wrapper = mountPage();

    expect(foodStore().load).toHaveBeenCalledTimes(1);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Косметика')
      ?.trigger('click');

    expect(cosmeticStore().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Косметики пока нет');

    upgradeStore().items.value = [upgradeItem];

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Улучшения')
      ?.trigger('click');

    expect(upgradeStore().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Лапа');
  });

  it('renders catalog items and applies search', async () => {
    foodStore().items.value = [foodItem];

    const wrapper = mountPage();

    expect(wrapper.text()).toContain('Морковка');
    expect(wrapper.text()).toContain('Голод: +20');

    await wrapper.find('input[type="search"]').setValue('мор');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Найти')
      ?.trigger('click');

    expect(foodStore().setSearch).toHaveBeenCalledWith('мор');
  });

  it('creates a food item through the dialog', async () => {
    const wrapper = mountPage();
    const store = foodStore();

    store.create.mockResolvedValue(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Создать')
      ?.trigger('click');

    const form = wrapper.get('form');

    await form.find('input[type="text"]').setValue('Морковка');

    const numbers = form.findAll('input[type="number"]');

    await numbers[0]?.setValue('10');
    await numbers[1]?.setValue('20');
    await numbers[2]?.setValue('5');

    await form.trigger('submit');

    expect(store.create).toHaveBeenCalledWith({
      name: 'Морковка',
      description: null,
      imageId: null,
      price: 10,
      isActive: true,
      hungerRestore: 20,
      moodBonus: 5,
    });
  });

  it('deletes the selected item after confirmation', async () => {
    foodStore().items.value = [foodItem];

    const wrapper = mountPage();
    const store = foodStore();

    store.remove.mockResolvedValue(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Удалить')
      ?.trigger('click');

    const confirm = wrapper
      .findAll('button')
      .filter((button) => button.text() === 'Удалить')
      .at(-1);

    await confirm?.trigger('click');

    expect(store.remove).toHaveBeenCalledWith('food-1');
  });
});

describe('AdminDailyRewardsPage', () => {
  function mountPage() {
    return mount(AdminDailyRewardsPage, { global: { stubs } });
  }

  it('loads rewards and cosmetic options', () => {
    dailyStore().rewards.value = [rewardItem];
    dailyStore().cosmetics.value = [cosmeticItem];

    const wrapper = mountPage();

    expect(dailyStore().load).toHaveBeenCalledTimes(1);
    expect(dailyStore().loadCosmetics).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('День 3');
    expect(wrapper.text()).toContain('Кепка');
  });

  it('updates the reward day from the dialog', async () => {
    dailyStore().rewards.value = [rewardItem];
    dailyStore().cosmetics.value = [cosmeticItem];

    const wrapper = mountPage();
    const store = dailyStore();

    store.update.mockResolvedValue(true);

    const edit = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Изменить');

    await edit?.trigger('click');

    const form = wrapper.get('form');

    await form.find('input[type="number"]').setValue('90');
    await form.find('select').setValue('cosmetic-1');
    await form.trigger('submit');

    expect(store.update).toHaveBeenCalledWith(3, {
      rewardCoins: 90,
      rewardItemId: 'cosmetic-1',
    });
  });

  it('blocks a negative reward', async () => {
    dailyStore().rewards.value = [rewardItem];

    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Изменить')
      ?.trigger('click');

    const form = wrapper.get('form');

    await form.find('input[type="number"]').setValue('-1');
    await form.trigger('submit');

    expect(dailyStore().update).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('неотрицательным');
  });

  it('creates a new reward day from the dialog', async () => {
    const wrapper = mountPage();
    const store = dailyStore();

    store.create.mockResolvedValue(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Создать')
      ?.trigger('click');

    const form = wrapper.get('form');
    const numbers = form.findAll('input[type="number"]');

    await numbers[0]?.setValue('2');
    await numbers[1]?.setValue('50');
    await form.trigger('submit');

    expect(store.create).toHaveBeenCalledWith({
      dayNumber: 2,
      rewardCoins: 50,
      rewardItemId: null,
    });
  });

  it('deletes a reward day after confirmation', async () => {
    dailyStore().rewards.value = [rewardItem];

    const wrapper = mountPage();
    const store = dailyStore();

    store.remove.mockResolvedValue(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Удалить')
      ?.trigger('click');

    const confirm = wrapper
      .findAll('button')
      .filter((button) => button.text() === 'Удалить')
      .at(-1);

    await confirm?.trigger('click');

    expect(store.remove).toHaveBeenCalledWith(3);
  });

  it('validates the day number when creating', async () => {
    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Создать')
      ?.trigger('click');

    const form = wrapper.get('form');
    const numbers = form.findAll('input[type="number"]');

    await numbers[0]?.setValue('9');
    await form.trigger('submit');

    expect(dailyStore().create).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('от 1 до 7');
  });
});

describe('AdminPetsPage', () => {
  function mountPage() {
    return mount(AdminPetsPage, { global: { stubs } });
  }

  it('loads pets and renders the owner', () => {
    petsStore().items.value = [petItem];

    const wrapper = mountPage();

    expect(petsStore().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Авава');
    expect(wrapper.text()).toContain('Alina');
    expect(wrapper.text()).toContain('Уровень: 4');
  });

  it('applies search and level filters', async () => {
    const wrapper = mountPage();
    const store = petsStore();

    await wrapper.find('input[type="search"]').setValue('ава');

    const numbers = wrapper.findAll('input[type="number"]');

    await numbers[0]?.setValue('2');
    await numbers[1]?.setValue('8');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Найти')
      ?.trigger('click');

    expect(store.setFilters).toHaveBeenCalledWith({
      search: 'ава',
      minLevel: 2,
      maxLevel: 8,
    });
  });

  it('updates the pet stats from the dialog', async () => {
    petsStore().items.value = [petItem];

    const wrapper = mountPage();
    const store = petsStore();

    store.updatePet.mockResolvedValue(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Питомец')
      ?.trigger('click');

    const form = wrapper.get('form');

    await form.find('input[type="text"]').setValue('Авава');
    await form.findAll('input[type="number"]')[0]?.setValue('5');
    await form.trigger('submit');

    expect(store.updatePet).toHaveBeenCalledWith('pet-1', {
      name: 'Авава',
      level: 5,
      xp: 60,
      hunger: 80,
      mood: 90,
    });
  });

  it('updates the owner statistics from the dialog', async () => {
    petsStore().items.value = [petItem];

    const wrapper = mountPage();
    const store = petsStore();

    store.updateStatistics.mockResolvedValue(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Статистика')
      ?.trigger('click');

    const form = wrapper.get('form');

    await form.findAll('input[type="number"]')[0]?.setValue('500');
    await form.trigger('submit');

    expect(store.updateStatistics).toHaveBeenCalledWith('pet-1', {
      coins: 500,
      totalCoinsEarned: 400,
      totalClicks: 40,
      totalFeeds: 5,
      streak: 3,
      clickPower: 2,
      autoIncome: 1,
    });
  });

  it('shows the empty state', () => {
    const wrapper = mountPage();

    expect(wrapper.text()).toContain('Питомцев не найдено');
  });
});
