import { ACHIEVEMENT_ADMIN_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createAdminAchievement,
  deleteAdminAchievement,
  getAdminAchievement,
  getAdminAchievements,
  updateAdminAchievement,
} from './admin-achievements.api';
import { request } from './http';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue({} as never);
});

describe('admin achievements api', () => {
  it('queries the catalog with filters', async () => {
    await getAdminAchievements({
      page: 2,
      limit: 10,
      conditionType: 'TOTAL_CLICKS',
      search: 'клик',
    });

    expect(mockedRequest).toHaveBeenCalledWith(
      `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}`,
      {
        method: 'QUERY',
        body: {
          page: 2,
          limit: 10,
          conditionType: 'TOTAL_CLICKS',
          search: 'клик',
        },
      },
    );
  });

  it('reads one achievement', async () => {
    await getAdminAchievement('achievement-1');

    expect(mockedRequest).toHaveBeenCalledWith(
      `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}/achievement-1`,
    );
  });

  it('creates, updates and deletes an achievement', async () => {
    const createInput = {
      code: 'FIRST_CLICK',
      title: 'Первый клик',
      conditionType: 'TOTAL_CLICKS' as const,
      conditionValue: 1,
      rewardCoins: 50,
    };

    await createAdminAchievement(createInput);
    await updateAdminAchievement('achievement-1', { rewardCoins: 100 });
    await deleteAdminAchievement('achievement-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}`,
      { method: 'POST', body: createInput },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}/achievement-1`,
      { method: 'PATCH', body: { rewardCoins: 100 } },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}/achievement-1`,
      { method: 'DELETE' },
    );
  });
});
