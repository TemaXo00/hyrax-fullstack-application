import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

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
import { useAdminUsersStore } from './admin-users.store';
import { useUiStore } from './ui.store';

vi.mock('../admin-users.api', () => ({
  getAdminUsers: vi.fn(),
  getAdminLogs: vi.fn(),
  blockAdminUser: vi.fn(),
  unblockAdminUser: vi.fn(),
  changeAdminUserRole: vi.fn(),
  getAdminUserSessions: vi.fn(),
  revokeAdminUserSessions: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedList = vi.mocked(getAdminUsers);
const mockedLogs = vi.mocked(getAdminLogs);
const mockedBlock = vi.mocked(blockAdminUser);
const mockedUnblock = vi.mocked(unblockAdminUser);
const mockedRole = vi.mocked(changeAdminUserRole);
const mockedSessions = vi.mocked(getAdminUserSessions);
const mockedRevoke = vi.mocked(revokeAdminUserSessions);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const users = [
  {
    id: 'user-1',
    nickname: 'joe_doe',
    role: 'PLAYER',
    roleLabel: 'Игрок',
    isBlocked: false,
    blockReason: null,
    blockedUntil: null,
    createdAt: '2026-12-14T10:00:00.000Z',
    lastLoginAt: null,
  },
] as never;

const sessions = [
  {
    id: 'session-1',
    localName: 'Ноутбук',
    ip: '127.0.0.1',
    userAgent: 'Chrome',
    isCurrent: true,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
] as never;

const logs = [
  {
    id: 'log-1',
    action: 'USER_BLOCKED',
    admin: { id: 'admin-1', nickname: 'admin' },
    targetUser: { id: 'user-1', nickname: 'joe_doe' },
    details: null,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
] as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ users, pagination } as never);
  mockedLogs.mockResolvedValue({ logs, pagination } as never);
  mockedBlock.mockResolvedValue(users[0]);
  mockedUnblock.mockResolvedValue(users[0]);
  mockedRole.mockResolvedValue(users[0]);
  mockedSessions.mockResolvedValue(sessions);
  mockedRevoke.mockResolvedValue(undefined);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('admin users store', () => {
  it('loads users with the default query', async () => {
    const store = useAdminUsersStore();

    await store.load();

    expect(mockedList).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(store.items).toEqual(users);
    expect(store.pagination).toEqual(pagination);
    expect(store.loading).toBe(false);
  });

  it('applies search, role and blocked filters', async () => {
    const store = useAdminUsersStore();

    store.setSearch('joe');
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        search: 'joe',
      }),
    );

    store.setRole('ADMIN');
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        search: 'joe',
        role: 'ADMIN',
      }),
    );

    store.setIsBlocked(true);
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 1,
        limit: 10,
        search: 'joe',
        role: 'ADMIN',
        isBlocked: true,
      }),
    );

    store.setPage(3);
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({
        page: 3,
        limit: 10,
        search: 'joe',
        role: 'ADMIN',
        isBlocked: true,
      }),
    );
  });

  it('ignores a search query shorter than three characters', async () => {
    const store = useAdminUsersStore();

    store.setSearch('ab');
    await vi.waitFor(() =>
      expect(mockedList).toHaveBeenLastCalledWith({ page: 1, limit: 10 }),
    );
  });

  it('blocks and unblocks a user', async () => {
    const store = useAdminUsersStore();
    const input = {
      blockReason: 'Нарушение правил',
      blockedUntil: '2026-12-21T10:00:00.000Z',
    };

    await expect(store.block('user-1', input)).resolves.toBe(true);
    expect(mockedBlock).toHaveBeenCalledWith('user-1', input);
    expect(useUiStore().alerts.at(-1)?.message).toContain('заблокирован');

    await expect(store.unblock('user-1')).resolves.toBe(true);
    expect(mockedUnblock).toHaveBeenCalledWith('user-1');
    expect(useUiStore().alerts.at(-1)?.message).toContain('разблокирован');
    expect(store.saving).toBe(false);
  });

  it('changes the user role', async () => {
    const store = useAdminUsersStore();

    await expect(store.changeRole('user-1', 'ADMIN')).resolves.toBe(true);

    expect(mockedRole).toHaveBeenCalledWith('user-1', { role: 'ADMIN' });
    expect(useUiStore().alerts.at(-1)?.message).toContain('Роль');
  });

  it('loads and revokes user sessions', async () => {
    const store = useAdminUsersStore();

    await store.loadSessions('user-1');

    expect(store.sessions).toEqual(sessions);
    expect(store.sessionsLoading).toBe(false);

    await expect(store.revokeSessions('user-1')).resolves.toBe(true);

    expect(mockedRevoke).toHaveBeenCalledWith('user-1');
    expect(store.sessions).toEqual([]);
    expect(useUiStore().alerts.at(-1)?.message).toContain('отозваны');
  });

  it('loads the recent admin log', async () => {
    const store = useAdminUsersStore();

    await store.loadLogs();

    expect(mockedLogs).toHaveBeenCalledWith({ page: 1, limit: 10 });
    expect(store.logs).toEqual(logs);
    expect(store.logsLoading).toBe(false);
  });

  it('reports failures and resets', async () => {
    mockedList.mockRejectedValue(new Error('offline'));
    mockedBlock.mockRejectedValue(new Error('offline'));

    const store = useAdminUsersStore();

    await store.load();
    await expect(
      store.block('user-1', {
        blockReason: 'Нарушение',
        blockedUntil: '2026-12-21T10:00:00.000Z',
      }),
    ).resolves.toBe(false);

    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');

    store.setRole('ADMIN');
    store.setSearch('joe');
    store.setIsBlocked(true);
    store.reset();

    expect(store.items).toEqual([]);
    expect(store.pagination).toBeNull();
    expect(store.page).toBe(1);
    expect(store.search).toBe('');
    expect(store.role).toBeNull();
    expect(store.isBlocked).toBeNull();
    expect(store.sessions).toEqual([]);
    expect(store.logs).toEqual([]);
  });
});
