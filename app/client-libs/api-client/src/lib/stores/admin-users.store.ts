import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  blockAdminUser,
  changeAdminUserRole,
  getAdminLogs,
  getAdminUserSessions,
  getAdminUsers,
  revokeAdminUserSessions,
  unblockAdminUser,
} from '../admin-users.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type {
  AdminBlockUserInput,
  AdminLog,
  AdminUser,
  AdminUserSession,
} from '../admin-users.api';
import type {
  PaginationMeta,
  UserPaginationInput,
  UserRole,
} from '@org/types';

const PAGE_LIMIT = 10;

export const useAdminUsersStore = defineStore('admin-users', () => {
  const items = ref<AdminUser[]>([]);
  const pagination = ref<PaginationMeta | null>(null);
  const page = ref(1);
  const search = ref('');
  const role = ref<UserRole | null>(null);
  const isBlocked = ref<boolean | null>(null);
  const loading = ref(false);
  const saving = ref(false);

  const sessions = ref<AdminUserSession[]>([]);
  const sessionsLoading = ref(false);

  const logs = ref<AdminLog[]>([]);
  const logsLoading = ref(false);

  function buildQuery(): UserPaginationInput {
    const normalized = search.value.trim();

    return {
      page: page.value,
      limit: PAGE_LIMIT,
      ...(normalized.length >= 3 ? { search: normalized } : {}),
      ...(role.value ? { role: role.value } : {}),
      ...(isBlocked.value !== null ? { isBlocked: isBlocked.value } : {}),
    };
  }

  async function load(): Promise<void> {
    loading.value = true;

    try {
      const result = await getAdminUsers(buildQuery());

      items.value = result.users;
      pagination.value = result.pagination;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function loadLogs(): Promise<void> {
    logsLoading.value = true;

    try {
      const result = await getAdminLogs({ page: 1, limit: 10 });

      logs.value = result.logs;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      logsLoading.value = false;
    }
  }

  async function block(
    userId: string,
    input: AdminBlockUserInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await blockAdminUser(userId, input);
      useUiStore().notify('Пользователь заблокирован.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function unblock(userId: string): Promise<boolean> {
    saving.value = true;

    try {
      await unblockAdminUser(userId);
      useUiStore().notify('Пользователь разблокирован.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function changeRole(
    userId: string,
    nextRole: UserRole,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await changeAdminUserRole(userId, { role: nextRole });
      useUiStore().notify('Роль пользователя обновлена.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function loadSessions(userId: string): Promise<void> {
    sessionsLoading.value = true;
    sessions.value = [];

    try {
      sessions.value = await getAdminUserSessions(userId);
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      sessionsLoading.value = false;
    }
  }

  async function revokeSessions(userId: string): Promise<boolean> {
    saving.value = true;

    try {
      await revokeAdminUserSessions(userId);
      sessions.value = [];
      useUiStore().notify('Все сессии пользователя отозваны.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  function setPage(next: number): void {
    page.value = next;
    void load();
  }

  function setSearch(value: string): void {
    search.value = value;
    page.value = 1;
    void load();
  }

  function setRole(value: UserRole | null): void {
    role.value = value;
    page.value = 1;
    void load();
  }

  function setIsBlocked(value: boolean | null): void {
    isBlocked.value = value;
    page.value = 1;
    void load();
  }

  function reset(): void {
    items.value = [];
    pagination.value = null;
    page.value = 1;
    search.value = '';
    role.value = null;
    isBlocked.value = null;
    sessions.value = [];
    logs.value = [];
  }

  return {
    items,
    pagination,
    page,
    search,
    role,
    isBlocked,
    loading,
    saving,
    sessions,
    sessionsLoading,
    logs,
    logsLoading,
    load,
    loadLogs,
    block,
    unblock,
    changeRole,
    loadSessions,
    revokeSessions,
    setPage,
    setSearch,
    setRole,
    setIsBlocked,
    reset,
  };
});
