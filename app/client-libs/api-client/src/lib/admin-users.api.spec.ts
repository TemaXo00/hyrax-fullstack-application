import { AUTH_ADMIN_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  blockAdminUser,
  changeAdminUserRole,
  getAdminLogs,
  getAdminUser,
  getAdminUserSessions,
  getAdminUsers,
  revokeAdminUserSessions,
  unblockAdminUser,
} from './admin-users.api';
import { request } from './http';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue({} as never);
});

describe('admin users api', () => {
  it('queries users with filters and reads a single user', async () => {
    await getAdminUsers({ page: 2, limit: 10, role: 'ADMIN' });
    await getAdminUser('user-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${AUTH_ADMIN_ROUTES.BASE}`,
      {
        method: 'QUERY',
        body: { page: 2, limit: 10, role: 'ADMIN' },
      },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${AUTH_ADMIN_ROUTES.BASE}/user-1`,
    );
  });

  it('reads and revokes user sessions', async () => {
    await getAdminUserSessions('user-1');
    await revokeAdminUserSessions('user-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${AUTH_ADMIN_ROUTES.BASE}/user-1/sessions`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${AUTH_ADMIN_ROUTES.BASE}/user-1/sessions`,
      { method: 'DELETE' },
    );
  });

  it('blocks, unblocks and changes the role', async () => {
    const input = {
      blockReason: 'Нарушение правил',
      blockedUntil: '2026-12-21T10:00:00.000Z',
    };

    await blockAdminUser('user-1', input);
    await unblockAdminUser('user-1');
    await changeAdminUserRole('user-1', { role: 'ADMIN' });

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${AUTH_ADMIN_ROUTES.BASE}/user-1/block`,
      { method: 'PATCH', body: input },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${AUTH_ADMIN_ROUTES.BASE}/user-1/unblock`,
      { method: 'PATCH' },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${AUTH_ADMIN_ROUTES.BASE}/user-1/role`,
      { method: 'PATCH', body: { role: 'ADMIN' } },
    );
  });

  it('queries the admin log', async () => {
    await getAdminLogs({ page: 1, limit: 8, action: 'USER_BLOCKED' });

    expect(mockedRequest).toHaveBeenCalledWith(
      `/${AUTH_ADMIN_ROUTES.BASE}/${AUTH_ADMIN_ROUTES.GET_LOGS}`,
      {
        method: 'QUERY',
        body: { page: 1, limit: 8, action: 'USER_BLOCKED' },
      },
    );
  });
});
