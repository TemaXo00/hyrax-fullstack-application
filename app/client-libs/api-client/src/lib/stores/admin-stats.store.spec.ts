import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAdminStats } from '../admin-stats.api';
import { getApiErrorMessage } from '../http';
import { useAdminStatsStore } from './admin-stats.store';
import { useUiStore } from './ui.store';

vi.mock('../admin-stats.api', () => ({
  getAdminStats: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedStats = vi.mocked(getAdminStats);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const stats = {
  users: 10,
  admins: 2,
  blockedUsers: 1,
  achievements: 7,
  pets: 4,
  recentLogs: [],
} as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedStats.mockResolvedValue(stats);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('admin stats store', () => {
  it('loads the dashboard stats', async () => {
    const store = useAdminStatsStore();

    await store.load();

    expect(store.stats).toEqual(stats);
    expect(store.loading).toBe(false);
  });

  it('reports failures, ignores a stale reload and resets', async () => {
    mockedStats.mockRejectedValue(new Error('offline'));

    const store = useAdminStatsStore();

    await store.load();

    expect(mockedErrorMessage).toHaveBeenCalled();
    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');
    expect(store.loading).toBe(false);

    await store.load();
    store.reset();

    expect(store.stats).toBeNull();
  });
});
