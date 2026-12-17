import { DAILY_REWARD_ADMIN_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type {
  CreateDailyRewardAdminInput,
  DailyRewardEntity,
  UpdateDailyRewardAdminInput,
} from '@org/types';

export type AdminDailyReward = Serialized<DailyRewardEntity>;

export async function getAdminDailyRewards(): Promise<AdminDailyReward[]> {
  return await request<AdminDailyReward[]>(
    `/${DAILY_REWARD_ADMIN_ROUTES.BASE}`,
  );
}

export async function createAdminDailyReward(
  input: CreateDailyRewardAdminInput,
): Promise<AdminDailyReward> {
  return await request<AdminDailyReward>(`/${DAILY_REWARD_ADMIN_ROUTES.BASE}`, {
    method: 'POST',
    body: input,
  });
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

export async function deleteAdminDailyReward(dayNumber: number): Promise<void> {
  await request<void>(`/${DAILY_REWARD_ADMIN_ROUTES.BASE}/${dayNumber}`, {
    method: 'DELETE',
  });
}
