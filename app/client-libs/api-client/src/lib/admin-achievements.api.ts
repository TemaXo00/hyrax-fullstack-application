import { ACHIEVEMENT_ADMIN_ROUTES } from '@org/types';

import { request } from './http';

import type { PaginationInput, Serialized } from './types';
import type {
  AchievementCondition,
  AchievementEntity,
  CreateAchievementAdminInput,
  PaginatedAchievementCatalogOutput,
  UpdateAchievementAdminInput,
} from '@org/types';

export type AdminAchievement = Serialized<AchievementEntity>;
export type PaginatedAdminAchievements =
  Serialized<PaginatedAchievementCatalogOutput>;

export interface AdminAchievementsQuery extends PaginationInput {
  conditionType?: AchievementCondition;
}

export async function getAdminAchievements(
  query: AdminAchievementsQuery = {},
): Promise<PaginatedAdminAchievements> {
  return await request<PaginatedAdminAchievements>(
    `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}`,
    {
      method: 'QUERY',
      body: query,
    },
  );
}

export async function getAdminAchievement(
  achievementId: string,
): Promise<AdminAchievement> {
  return await request<AdminAchievement>(
    `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}/${achievementId}`,
  );
}

export async function createAdminAchievement(
  input: CreateAchievementAdminInput,
): Promise<AdminAchievement> {
  return await request<AdminAchievement>(
    `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}`,
    {
      method: 'POST',
      body: input,
    },
  );
}

export async function updateAdminAchievement(
  achievementId: string,
  input: UpdateAchievementAdminInput,
): Promise<AdminAchievement> {
  return await request<AdminAchievement>(
    `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}/${achievementId}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}

export async function deleteAdminAchievement(
  achievementId: string,
): Promise<void> {
  await request<void>(
    `/${ACHIEVEMENT_ADMIN_ROUTES.BASE}/${achievementId}`,
    {
      method: 'DELETE',
    },
  );
}
