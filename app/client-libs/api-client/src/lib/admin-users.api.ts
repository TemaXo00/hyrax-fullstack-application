import { AUTH_ADMIN_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type {
  AdminLogEntity,
  AdminLogQueryInput,
  BlockUserInput,
  PaginatedAdminLogsOutput,
  PaginatedUsersOutput,
  SessionEntity,
  UpdateUserRoleInput,
  UserEntity,
  UserPaginationInput,
} from '@org/types';

export type AdminUser = Serialized<UserEntity>;
export type AdminUserSession = Serialized<SessionEntity>;
export type PaginatedAdminUsers = Serialized<PaginatedUsersOutput>;
export type AdminLog = Serialized<AdminLogEntity>;
export type PaginatedAdminLogs = Serialized<PaginatedAdminLogsOutput>;
export type AdminBlockUserInput = Serialized<BlockUserInput>;

export async function getAdminUsers(
  query: UserPaginationInput = {},
): Promise<PaginatedAdminUsers> {
  return await request<PaginatedAdminUsers>(`/${AUTH_ADMIN_ROUTES.BASE}`, {
    method: 'QUERY',
    body: query,
  });
}

export async function getAdminUser(userId: string): Promise<AdminUser> {
  return await request<AdminUser>(
    `/${AUTH_ADMIN_ROUTES.BASE}/${userId}`,
  );
}

export async function getAdminUserSessions(
  userId: string,
): Promise<AdminUserSession[]> {
  return await request<AdminUserSession[]>(
    `/${AUTH_ADMIN_ROUTES.BASE}/${userId}/sessions`,
  );
}

export async function revokeAdminUserSessions(userId: string): Promise<void> {
  await request<void>(`/${AUTH_ADMIN_ROUTES.BASE}/${userId}/sessions`, {
    method: 'DELETE',
  });
}

export async function blockAdminUser(
  userId: string,
  input: AdminBlockUserInput,
): Promise<AdminUser> {
  return await request<AdminUser>(
    `/${AUTH_ADMIN_ROUTES.BASE}/${userId}/block`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}

export async function unblockAdminUser(userId: string): Promise<AdminUser> {
  return await request<AdminUser>(
    `/${AUTH_ADMIN_ROUTES.BASE}/${userId}/unblock`,
    {
      method: 'PATCH',
    },
  );
}

export async function changeAdminUserRole(
  userId: string,
  input: UpdateUserRoleInput,
): Promise<AdminUser> {
  return await request<AdminUser>(
    `/${AUTH_ADMIN_ROUTES.BASE}/${userId}/role`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}

export async function getAdminLogs(
  query: AdminLogQueryInput = {},
): Promise<PaginatedAdminLogs> {
  return await request<PaginatedAdminLogs>(
    `/${AUTH_ADMIN_ROUTES.BASE}/${AUTH_ADMIN_ROUTES.GET_LOGS}`,
    {
      method: 'QUERY',
      body: query,
    },
  );
}
