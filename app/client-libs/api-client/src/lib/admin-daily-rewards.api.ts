import { DAILY_REWARD_ADMIN_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type {
  DailyRewardEntity,
  UpdateDailyRewardAdminInput,
} from '@org/types';

export type AdminDailyReward = Serialized<DailyRewardEntity>;

export async function getAdminDailyRewards(): Promise<AdminDailyReward[]> {
  return await request<AdminDailyReward[]>(
    `/${DAILY_REWARD_ADMIN_ROUTES.BASE}`,
  );
}

export async function updateAdminDailyReward(
  dayNumber: number,
  input: UpdateDailyRewardAdminInput,
): Promise<AdminDailyReward> {
  return await request<AdminDailyReward>(
    `/${DAILY_REWARD_ADMIN_ROUTES.BASE}/${dayNumber}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}
