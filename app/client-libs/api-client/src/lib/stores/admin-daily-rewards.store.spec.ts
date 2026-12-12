import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getAdminDailyRewards,
  updateAdminDailyReward,
} from '../admin-daily-rewards.api';
import { getAdminCosmetics } from '../admin-shop.api';
import { useAdminDailyRewardsStore } from './admin-daily-rewards.store';
import { useUiStore } from './ui.store';

vi.mock('../admin-daily-rewards.api', () => ({
  getAdminDailyRewards: vi.fn(),
  updateAdminDailyReward: vi.fn(),
}));

vi.mock('../admin-shop.api', () => ({
  getAdminCosmetics: vi.fn(),
}));

const mockedRewards = vi.mocked(getAdminDailyRewards);
const mockedUpdate = vi.mocked(updateAdminDailyReward);
const mockedCosmetics = vi.mocked(getAdminCosmetics);

const pagination = {
  page: 1,
  limit: 100,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const cosmetic = {
  id: 'cosmetic-1',
  name: 'Кепка',
  rarityLabel: 'Обычная',
} as never;

const reward = {
  id: 'reward-1',
  dayNumber: 3,
  rewardCoins: 70,
  rewardItem: cosmetic,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
} as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedRewards.mockResolvedValue([reward] as never);
  mockedCosmetics.mockResolvedValue({
    cosmetics: [cosmetic],
    pagination,
  } as never);
});

describe('admin daily rewards store', () => {
  it('loads rewards and cosmetic options', async () => {
    const store = useAdminDailyRewardsStore();

    await store.load();
    await store.loadCosmetics();

    expect(store.rewards).toEqual([reward]);
    expect(store.cosmetics).toEqual([cosmetic]);
    expect(store.loading).toBe(false);
    expect(mockedCosmetics).toHaveBeenCalledWith({ page: 1, limit: 100 });
  });

  it('updates a reward day and reloads the list', async () => {
    const store = useAdminDailyRewardsStore();

    await store.update(3, { rewardCoins: 80, rewardItemId: 'cosmetic-1' });

    expect(mockedUpdate).toHaveBeenCalledWith(3, {
      rewardCoins: 80,
      rewardItemId: 'cosmetic-1',
    });
    expect(mockedRewards).toHaveBeenCalledTimes(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('обновлена');
    expect(store.saving).toBe(false);
  });

  it('reports failures and resets state', async () => {
    const store = useAdminDailyRewardsStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    mockedUpdate.mockRejectedValueOnce(new Error('offline'));

    await expect(store.update(3, { rewardCoins: 0 })).resolves.toBe(false);
    expect(fail).toHaveBeenCalledWith('offline');

    await store.load();
    await store.loadCosmetics();
    store.reset();

    expect(store.rewards).toEqual([]);
    expect(store.cosmetics).toEqual([]);
  });

  it('reports load failures', async () => {
    const store = useAdminDailyRewardsStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    mockedRewards.mockRejectedValueOnce(new Error('offline'));
    mockedCosmetics.mockRejectedValueOnce(new Error('offline'));

    await store.load();
    await store.loadCosmetics();

    expect(fail).toHaveBeenCalledTimes(2);
    expect(store.loading).toBe(false);
  });
});
