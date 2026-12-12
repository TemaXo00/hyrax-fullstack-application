import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAdminCosmetic,
  createAdminFood,
  createAdminUpgrade,
  deleteAdminCosmetic,
  deleteAdminFood,
  deleteAdminUpgrade,
  getAdminCosmetics,
  getAdminFoods,
  getAdminUpgrades,
  updateAdminCosmetic,
  updateAdminFood,
  updateAdminUpgrade,
} from '../admin-shop.api';
import { useAdminCosmeticStore } from './admin-cosmetic.store';
import { useAdminFoodStore } from './admin-food.store';
import { useAdminUpgradeStore } from './admin-upgrade.store';
import { useUiStore } from './ui.store';

vi.mock('../admin-shop.api', () => ({
  getAdminFoods: vi.fn(),
  createAdminFood: vi.fn(),
  updateAdminFood: vi.fn(),
  deleteAdminFood: vi.fn(),
  getAdminCosmetics: vi.fn(),
  createAdminCosmetic: vi.fn(),
  updateAdminCosmetic: vi.fn(),
  deleteAdminCosmetic: vi.fn(),
  getAdminUpgrades: vi.fn(),
  createAdminUpgrade: vi.fn(),
  updateAdminUpgrade: vi.fn(),
  deleteAdminUpgrade: vi.fn(),
}));

const mockedFoods = vi.mocked(getAdminFoods);
const mockedCreateFood = vi.mocked(createAdminFood);
const mockedUpdateFood = vi.mocked(updateAdminFood);
const mockedDeleteFood = vi.mocked(deleteAdminFood);
const mockedCosmetics = vi.mocked(getAdminCosmetics);
const mockedCreateCosmetic = vi.mocked(createAdminCosmetic);
const mockedUpdateCosmetic = vi.mocked(updateAdminCosmetic);
const mockedDeleteCosmetic = vi.mocked(deleteAdminCosmetic);
const mockedUpgrades = vi.mocked(getAdminUpgrades);
const mockedCreateUpgrade = vi.mocked(createAdminUpgrade);
const mockedUpdateUpgrade = vi.mocked(updateAdminUpgrade);
const mockedDeleteUpgrade = vi.mocked(deleteAdminUpgrade);

const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const food = {
  id: 'food-1',
  name: 'Морковка',
  description: null,
  price: 10,
  imageUrl: null,
  isActive: true,
  hungerRestore: 20,
  moodBonus: 5,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as never;

const cosmetic = {
  id: 'cosmetic-1',
  name: 'Кепка',
  description: null,
  price: 100,
  imageUrl: null,
  isActive: true,
  slot: 'HAT',
  slotLabel: 'Головной убор',
  rarity: 'COMMON',
  rarityLabel: 'Обычная',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as never;

const upgrade = {
  id: 'upgrade-1',
  name: 'Лапа',
  description: null,
  imageUrl: null,
  effectType: 'CLICK_POWER',
  effectTypeLabel: 'Сила клика',
  effectValue: 1,
  basePrice: 100,
  priceMultiplier: '1.5',
  maxLevel: 10,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();

  mockedFoods.mockResolvedValue({ foods: [food], pagination } as never);
  mockedCosmetics.mockResolvedValue({
    cosmetics: [cosmetic],
    pagination,
  } as never);
  mockedUpgrades.mockResolvedValue({
    upgrades: [upgrade],
    pagination,
  } as never);
});

describe('admin food store', () => {
  it('loads foods with pagination and search', async () => {
    const store = useAdminFoodStore();

    await store.load();

    expect(mockedFoods).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(store.items).toEqual([food]);
    expect(store.pagination).toEqual(pagination);
    expect(store.loading).toBe(false);

    store.search = 'мор';
    store.setSearch('мор');

    expect(mockedFoods).toHaveBeenLastCalledWith({
      page: 1,
      limit: 10,
      search: 'мор',
    });
  });

  it('creates, updates and removes foods', async () => {
    const store = useAdminFoodStore();

    await store.create({
      name: 'Морковка',
      price: 10,
      hungerRestore: 1,
      moodBonus: 1,
    });
    await store.update('food-1', { price: 12 });
    await store.load();
    store.page = 2;
    await store.remove('food-1');

    expect(mockedCreateFood).toHaveBeenCalledTimes(1);
    expect(mockedUpdateFood).toHaveBeenCalledWith('food-1', { price: 12 });
    expect(mockedDeleteFood).toHaveBeenCalledWith('food-1');
    expect(store.page).toBe(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('удалена');
  });

  it('reports failures and resets state', async () => {
    const store = useAdminFoodStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    mockedCreateFood.mockRejectedValueOnce(new Error('offline'));

    await expect(
      store.create({
        name: 'Морковка',
        price: 10,
        hungerRestore: 1,
        moodBonus: 1,
      }),
    ).resolves.toBe(false);
    expect(fail).toHaveBeenCalledWith('offline');

    store.search = 'кот';
    store.reset();

    expect(store.items).toEqual([]);
    expect(store.pagination).toBeNull();
    expect(store.page).toBe(1);
    expect(store.search).toBe('');
  });
});

describe('admin cosmetic store', () => {
  it('loads cosmetics and options', async () => {
    const store = useAdminCosmeticStore();

    await store.load();
    await store.loadOptions();

    expect(store.items).toEqual([cosmetic]);
    expect(store.options).toEqual([cosmetic]);
    expect(mockedCosmetics).toHaveBeenLastCalledWith({ page: 1, limit: 100 });
  });

  it('creates, updates and removes cosmetics', async () => {
    const store = useAdminCosmeticStore();

    await store.create({
      name: 'Кепка',
      price: 100,
      slot: 'HAT',
      rarity: 'COMMON',
    });
    await store.update('cosmetic-1', { price: 120 });
    await store.remove('cosmetic-1');

    expect(mockedCreateCosmetic).toHaveBeenCalledTimes(1);
    expect(mockedUpdateCosmetic).toHaveBeenCalledWith('cosmetic-1', {
      price: 120,
    });
    expect(mockedDeleteCosmetic).toHaveBeenCalledWith('cosmetic-1');
  });

  it('reports options failures', async () => {
    const store = useAdminCosmeticStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    mockedCosmetics.mockRejectedValueOnce(new Error('offline'));

    await store.loadOptions();

    expect(fail).toHaveBeenCalledWith('offline');
    expect(store.optionsLoading).toBe(false);
  });
});

describe('admin upgrade store', () => {
  it('loads, creates, updates and removes upgrades', async () => {
    const store = useAdminUpgradeStore();

    await store.load();
    await store.create({
      name: 'Лапа',
      effectType: 'CLICK_POWER',
      effectValue: 1,
      basePrice: 100,
      priceMultiplier: 1.5,
      maxLevel: 10,
    });
    await store.update('upgrade-1', { maxLevel: 20 });
    await store.remove('upgrade-1');

    expect(store.items).toEqual([upgrade]);
    expect(mockedCreateUpgrade).toHaveBeenCalledTimes(1);
    expect(mockedUpdateUpgrade).toHaveBeenCalledWith('upgrade-1', {
      maxLevel: 20,
    });
    expect(mockedDeleteUpgrade).toHaveBeenCalledWith('upgrade-1');
  });

  it('reports load failures', async () => {
    const store = useAdminUpgradeStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    mockedUpgrades.mockRejectedValueOnce(new Error('offline'));

    await store.load();

    expect(fail).toHaveBeenCalledWith('offline');
    expect(store.loading).toBe(false);
  });
});
