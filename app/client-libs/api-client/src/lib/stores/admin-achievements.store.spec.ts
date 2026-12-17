import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAdminAchievement,
  deleteAdminAchievement,
  getAdminAchievements,
  updateAdminAchievement,
} from '../admin-achievements.api';
import { getApiErrorMessage } from '../http';
import { useAdminAchievementsStore } from './admin-achievements.store';
import { useUiStore } from './ui.store';

vi.mock('../admin-achievements.api', () => ({
  getAdminAchievements: vi.fn(),
  createAdminAchievement: vi.fn(),
  updateAdminAchievement: vi.fn(),
  deleteAdminAchievement: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedList = vi.mocked(getAdminAchievements);
const mockedCreate = vi.mocked(createAdminAchievement);
const mockedUpdate = vi.mocked(updateAdminAchievement);
const mockedDelete = vi.mocked(deleteAdminAchievement);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const achievements = [
  {
    id: 'achievement-1',
    code: 'FIRST_CLICK',
    title: 'Первый клик',
    description: null,
    imageId: null,
    conditionType: 'TOTAL_CLICKS',
    conditionTypeLabel: 'Всего кликов',
    conditionValue: 1,
    rewardCoins: 50,
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-14T10:00:00.000Z',
  },
] as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ achievements, pagination } as never);
  mockedCreate.mockResolvedValue(achievements[0]);
  mockedUpdate.mockResolvedValue(achievements[0]);
  mockedDelete.mockResolvedValue(undefined);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('admin achievements store', () => {
  it('loads the catalog with the default query', async () => {
    const store = useAdminAchievementsStore();

    await store.load();

    expect(mockedList).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(store.items).toEqual(achievements);
    expect(store.pagination).toEqual(pagination);
    expect(store.loading).toBe(false);
  });

  it('applies condition, search and pagination filters', async () => {
    const store = useAdminAchievementsStore();

    store.setCondition('TOTAL_CLICKS');
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        conditionType: 'TOTAL_CLICKS',
      }),
    );

    store.setSearch('перв');
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        conditionType: 'TOTAL_CLICKS',
        search: 'перв',
      }),
    );

    store.setPage(2);
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 2,
        limit: 10,
        conditionType: 'TOTAL_CLICKS',
        search: 'перв',
      }),
    );
  });

  it('ignores a search query shorter than three characters', async () => {
    const store = useAdminAchievementsStore();

    store.setSearch('ab');
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({ page: 1, limit: 10 }),
    );
  });

  it('creates and updates an achievement', async () => {
    const store = useAdminAchievementsStore();
    const input = {
      code: 'FIRST_CLICK',
      title: 'Первый клик',
      conditionType: 'TOTAL_CLICKS' as const,
      conditionValue: 1,
      rewardCoins: 50,
    };

    await expect(store.create(input)).resolves.toBe(true);

    expect(mockedCreate).toHaveBeenCalledWith(input);
    expect(useUiStore().alerts.at(-1)?.message).toContain('создано');
    expect(store.page).toBe(1);
    expect(store.saving).toBe(false);

    await expect(
      store.update('achievement-1', { rewardCoins: 100 }),
    ).resolves.toBe(true);

    expect(mockedUpdate).toHaveBeenCalledWith('achievement-1', {
      rewardCoins: 100,
    });
    expect(useUiStore().alerts.at(-1)?.message).toContain('обновлено');
  });

  it('deletes an achievement and moves back from an empty last page', async () => {
    const store = useAdminAchievementsStore();

    await store.load();
    store.page = 2;

    await expect(store.remove('achievement-1')).resolves.toBe(true);

    expect(mockedDelete).toHaveBeenCalledWith('achievement-1');
    expect(store.page).toBe(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('удалено');
  });

  it('deletes from the first page without changing it', async () => {
    const store = useAdminAchievementsStore();

    await store.load();

    await expect(store.remove('achievement-1')).resolves.toBe(true);

    expect(store.page).toBe(1);
  });

  it('reports failures and resets', async () => {
    mockedList.mockRejectedValue(new Error('offline'));
    mockedCreate.mockRejectedValue(new Error('offline'));

    const store = useAdminAchievementsStore();

    await store.load();
    await expect(
      store.create({
        code: 'FIRST_CLICK',
        title: 'Первый клик',
        conditionType: 'TOTAL_CLICKS',
        conditionValue: 1,
        rewardCoins: 50,
      }),
    ).resolves.toBe(false);

    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');

    store.setCondition('STREAK');
    store.setSearch('серия');
    store.reset();

    expect(store.items).toEqual([]);
    expect(store.pagination).toBeNull();
    expect(store.page).toBe(1);
    expect(store.search).toBe('');
    expect(store.conditionType).toBeNull();
  });
});
