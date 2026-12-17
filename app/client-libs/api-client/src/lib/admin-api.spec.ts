import { DAILY_REWARD_ADMIN_ROUTES, SHOP_ADMIN_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getAdminDailyRewards,
  updateAdminDailyReward,
} from './admin-daily-rewards.api';
import {
  createAdminCosmetic,
  createAdminFood,
  createAdminUpgrade,
  deleteAdminCosmetic,
  deleteAdminFood,
  deleteAdminUpgrade,
  getAdminCosmetic,
  getAdminCosmetics,
  getAdminFood,
  getAdminFoods,
  getAdminUpgrade,
  getAdminUpgrades,
  updateAdminCosmetic,
  updateAdminFood,
  updateAdminUpgrade,
} from './admin-shop.api';
import { request } from './http';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue(undefined);
});

describe('admin shop api', () => {
  it('queries catalogs with pagination', async () => {
    await getAdminFoods({ page: 2, limit: 5 });
    await getAdminCosmetics();
    await getAdminUpgrades({ search: 'лапа' });

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${SHOP_ADMIN_ROUTES.FOODS_BASE}`,
      { method: 'QUERY', body: { page: 2, limit: 5 } },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}`,
      { method: 'QUERY', body: {} },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}`,
      { method: 'QUERY', body: { search: 'лапа' } },
    );
  });

  it('loads single catalog items', async () => {
    await getAdminFood('food-1');
    await getAdminCosmetic('cosmetic-1');
    await getAdminUpgrade('upgrade-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${SHOP_ADMIN_ROUTES.FOODS_BASE}/food-1`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}/cosmetic-1`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}/upgrade-1`,
    );
  });

  it('creates, updates and deletes food', async () => {
    const input = {
      name: 'Морковка',
      price: 10,
      hungerRestore: 20,
      moodBonus: 5,
    };

    await createAdminFood(input);
    await updateAdminFood('food-1', { price: 12 });
    await deleteAdminFood('food-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${SHOP_ADMIN_ROUTES.FOODS_BASE}`,
      { method: 'POST', body: input },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${SHOP_ADMIN_ROUTES.FOODS_BASE}/food-1`,
      { method: 'PATCH', body: { price: 12 } },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${SHOP_ADMIN_ROUTES.FOODS_BASE}/food-1`,
      { method: 'DELETE' },
    );
  });

  it('creates, updates and deletes cosmetics', async () => {
    const input = {
      name: 'Кепка',
      price: 100,
      slot: 'HAT' as const,
      rarity: 'COMMON' as const,
    };

    await createAdminCosmetic(input);
    await updateAdminCosmetic('cosmetic-1', { price: 120 });
    await deleteAdminCosmetic('cosmetic-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}`,
      { method: 'POST', body: input },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}/cosmetic-1`,
      { method: 'PATCH', body: { price: 120 } },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}/cosmetic-1`,
      { method: 'DELETE' },
    );
  });

  it('creates, updates and deletes upgrades', async () => {
    const input = {
      name: 'Лапа',
      effectType: 'CLICK_POWER' as const,
      effectValue: 1,
      basePrice: 100,
      priceMultiplier: 1.5,
      maxLevel: 10,
    };

    await createAdminUpgrade(input);
    await updateAdminUpgrade('upgrade-1', { maxLevel: 20 });
    await deleteAdminUpgrade('upgrade-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}`,
      { method: 'POST', body: input },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}/upgrade-1`,
      { method: 'PATCH', body: { maxLevel: 20 } },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}/upgrade-1`,
      { method: 'DELETE' },
    );
  });
});

describe('admin daily rewards api', () => {
  it('loads rewards and updates a day', async () => {
    await getAdminDailyRewards();
    await updateAdminDailyReward(3, {
      rewardCoins: 70,
      rewardItemId: 'cosmetic-1',
    });

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${DAILY_REWARD_ADMIN_ROUTES.BASE}`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${DAILY_REWARD_ADMIN_ROUTES.BASE}/3`,
      {
        method: 'PATCH',
        body: { rewardCoins: 70, rewardItemId: 'cosmetic-1' },
      },
    );
  });
});
