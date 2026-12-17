import { AUTH_SESSION_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request } from './http';
import {
  changeSessionLocalName,
  deleteOtherSessions,
  deleteSession,
  getMySessions,
} from './session.api';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue([] as never);
});

describe('session api', () => {
  it('loads the current user sessions', async () => {
    await getMySessions();

    expect(mockedRequest).toHaveBeenCalledWith(`/${AUTH_SESSION_ROUTES.BASE}`, {
      method: 'GET',
    });
  });

  it('renames a session', async () => {
    await changeSessionLocalName('session-1', { localName: 'Ноутбук' });

    expect(mockedRequest).toHaveBeenCalledWith(
      `/${AUTH_SESSION_ROUTES.BASE}/session-1`,
      { method: 'PATCH', body: { localName: 'Ноутбук' } },
    );
  });

  it('terminates one or all other sessions', async () => {
    await deleteSession('session-1');
    await deleteOtherSessions();

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${AUTH_SESSION_ROUTES.BASE}/session-1`,
      { method: 'DELETE' },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${AUTH_SESSION_ROUTES.BASE}`,
      { method: 'DELETE' },
    );
  });
});
