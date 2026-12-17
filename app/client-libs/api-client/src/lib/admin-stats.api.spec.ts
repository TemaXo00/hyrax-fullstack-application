import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getAdminAchievements } from './admin-achievements.api';
import { getAdminPets } from './admin-pets.api';
import { getAdminStats } from './admin-stats.api';
import { getAdminLogs, getAdminUsers } from './admin-users.api';

vi.mock('./admin-achievements.api', () => ({
  getAdminAchievements: vi.fn(),
}));

vi.mock('./admin-pets.api', () => ({
  getAdminPets: vi.fn(),
}));

vi.mock('./admin-users.api', () => ({
  getAdminUsers: vi.fn(),
  getAdminLogs: vi.fn(),
}));

const mockedUsers = vi.mocked(getAdminUsers);
const mockedAchievements = vi.mocked(getAdminAchievements);
const mockedPets = vi.mocked(getAdminPets);
const mockedLogs = vi.mocked(getAdminLogs);

const pagination = (total: number) => ({
  page: 1,
  limit: 1,
  total,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
});

beforeEach(() => {
  vi.clearAllMocks();
  mockedUsers.mockImplementation(
    async (query = {}) =>
      ({
        users: [],
        pagination: pagination(
          query.role === 'ADMIN' ? 2 : query.isBlocked ? 1 : 10,
        ),
      }) as never,
  );
  mockedAchievements.mockResolvedValue({
    achievements: [],
    pagination: pagination(7),
  } as never);
  mockedPets.mockResolvedValue({
    pets: [],
    pagination: pagination(4),
  } as never);
  mockedLogs.mockResolvedValue({
    logs: [{ id: 'log-1' }],
    pagination: pagination(1),
  } as never);
});

describe('admin stats api', () => {
  it('aggregates counters from the existing admin endpoints', async () => {
    const stats = await getAdminStats();

    expect(mockedUsers).toHaveBeenNthCalledWith(1, { page: 1, limit: 1 });
    expect(mockedUsers).toHaveBeenNthCalledWith(2, {
      page: 1,
      limit: 1,
      role: 'ADMIN',
    });
    expect(mockedUsers).toHaveBeenNthCalledWith(3, {
      page: 1,
      limit: 1,
      isBlocked: true,
    });
    expect(mockedAchievements).toHaveBeenCalledWith({ page: 1, limit: 1 });
    expect(mockedPets).toHaveBeenCalledWith({ page: 1, limit: 1 });
    expect(mockedLogs).toHaveBeenCalledWith({ page: 1, limit: 8 });
    expect(stats).toEqual({
      users: 10,
      admins: 2,
      blockedUsers: 1,
      achievements: 7,
      pets: 4,
      recentLogs: [{ id: 'log-1' }],
    });
  });
});
