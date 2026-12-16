import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getApiErrorMessage } from '../http';
import {
  changeSessionLocalName,
  deleteOtherSessions,
  deleteSession,
  getMySessions,
} from '../session.api';
import { useSessionStore } from './session.store';
import { useUiStore } from './ui.store';

vi.mock('../session.api', () => ({
  getMySessions: vi.fn(),
  changeSessionLocalName: vi.fn(),
  deleteSession: vi.fn(),
  deleteOtherSessions: vi.fn(),
}));

vi.mock('../http', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../http')>();

  return { ...actual, getApiErrorMessage: vi.fn() };
});

const mockedList = vi.mocked(getMySessions);
const mockedRename = vi.mocked(changeSessionLocalName);
const mockedDelete = vi.mocked(deleteSession);
const mockedDeleteOthers = vi.mocked(deleteOtherSessions);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const sessions = [
  {
    id: 'session-1',
    localName: 'Ноутбук',
    ip: '127.0.0.1',
    userAgent: 'Chrome',
    isCurrent: true,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'session-2',
    localName: null,
    ip: '10.0.0.5',
    userAgent: 'Safari',
    isCurrent: false,
    createdAt: '2026-12-13T10:00:00.000Z',
  },
] as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue(sessions);
  mockedRename.mockResolvedValue(sessions[0]);
  mockedDelete.mockResolvedValue(undefined);
  mockedDeleteOthers.mockResolvedValue(undefined);
  mockedErrorMessage.mockReturnValue('Ошибка');
});

describe('session store', () => {
  it('loads sessions', async () => {
    const store = useSessionStore();

    await store.load();

    expect(store.sessions).toEqual(sessions);
    expect(store.loading).toBe(false);
  });

  it('renames a session and reloads', async () => {
    const store = useSessionStore();

    await expect(store.rename('session-1', 'Дом')).resolves.toBe(true);

    expect(mockedRename).toHaveBeenCalledWith('session-1', {
      localName: 'Дом',
    });
    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('Название');
    expect(store.saving).toBe(false);
  });

  it('revokes a session and all other sessions', async () => {
    const store = useSessionStore();

    await expect(store.revoke('session-2')).resolves.toBe(true);

    expect(mockedDelete).toHaveBeenCalledWith('session-2');
    expect(useUiStore().alerts.at(-1)?.message).toContain('Сессия завершена');

    await expect(store.revokeOthers()).resolves.toBe(true);

    expect(mockedDeleteOthers).toHaveBeenCalled();
    expect(useUiStore().alerts.at(-1)?.message).toContain('Остальные');
  });

  it('reports failures and resets', async () => {
    mockedList.mockRejectedValue(new Error('offline'));

    const store = useSessionStore();

    await store.load();

    expect(mockedErrorMessage).toHaveBeenCalled();
    expect(store.loading).toBe(false);

    store.sessions = sessions;
    store.reset();

    expect(store.sessions).toEqual([]);
  });

  it('returns false when a session action fails', async () => {
    mockedDelete.mockRejectedValue(new Error('offline'));

    const store = useSessionStore();

    await expect(store.revoke('session-2')).resolves.toBe(false);
    expect(useUiStore().alerts.at(-1)?.tone).toBe('error');
  });
});
