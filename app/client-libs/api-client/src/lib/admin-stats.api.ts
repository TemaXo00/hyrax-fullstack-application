import { getAdminAchievements } from './admin-achievements.api';
import { getAdminPets } from './admin-pets.api';
import { getAdminLogs, getAdminUsers } from './admin-users.api';

import type { AdminLog } from './admin-users.api';

export interface AdminStats {
  users: number;
  admins: number;
  blockedUsers: number;
  achievements: number;
  pets: number;
  recentLogs: AdminLog[];
}

/**
 * Сводная статистика админки. Отдельного агрегирующего эндпоинта в API нет,
 * поэтому показатели собираются из существующих админских запросов.
 */
export async function getAdminStats(): Promise<AdminStats> {
  const [users, admins, blockedUsers, achievements, pets, logs] =
    await Promise.all([
      getAdminUsers({ page: 1, limit: 1 }),
      getAdminUsers({ page: 1, limit: 1, role: 'ADMIN' }),
      getAdminUsers({ page: 1, limit: 1, isBlocked: true }),
      getAdminAchievements({ page: 1, limit: 1 }),
      getAdminPets({ page: 1, limit: 1 }),
      getAdminLogs({ page: 1, limit: 8 }),
    ]);

  return {
    users: users.pagination.total,
    admins: admins.pagination.total,
    blockedUsers: blockedUsers.pagination.total,
    achievements: achievements.pagination.total,
    pets: pets.pagination.total,
    recentLogs: logs.logs,
  };
}
