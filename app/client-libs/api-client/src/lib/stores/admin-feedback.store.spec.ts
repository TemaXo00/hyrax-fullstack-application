import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  deleteAdminFeedback,
  getAdminFeedback,
  updateAdminFeedback,
} from '../feedback.api';
import { useAdminFeedbackStore } from './admin-feedback.store';
import { useUiStore } from './ui.store';

vi.mock('../feedback.api', () => ({
  deleteAdminFeedback: vi.fn(),
  getAdminFeedback: vi.fn(),
  updateAdminFeedback: vi.fn(),
}));

const mockedList = vi.mocked(getAdminFeedback);
const mockedUpdate = vi.mocked(updateAdminFeedback);
const mockedDelete = vi.mocked(deleteAdminFeedback);

const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const feedback = {
  id: 'feedback-1',
  user: { id: 'user-1', nickname: 'joe_doe' },
  category: 'IDEA',
  categoryLabel: 'Идея',
  message: 'Хочется больше фонов',
  status: 'NEW',
  statusLabel: 'Новое',
  adminComment: null,
  createdAt: '2026-12-14T10:00:00.000Z',
  updatedAt: '2026-12-14T10:00:00.000Z',
} as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedList.mockResolvedValue({ feedback: [feedback], pagination } as never);
  mockedUpdate.mockResolvedValue(feedback);
  mockedDelete.mockResolvedValue(undefined);
});

describe('admin feedback store', () => {
  it('loads feedback with pagination', async () => {
    const store = useAdminFeedbackStore();

    await store.load();

    expect(store.items).toEqual([feedback]);
    expect(store.pagination).toEqual(pagination);
    expect(store.loading).toBe(false);
    expect(mockedList).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });

  it('applies search, category and status filters', async () => {
    const store = useAdminFeedbackStore();

    store.search = '  фон  ';
    store.category = 'IDEA';
    store.status = 'NEW';

    await store.load();

    expect(mockedList).toHaveBeenLastCalledWith({
      page: 1,
      limit: 10,
      search: 'фон',
      category: 'IDEA',
      status: 'NEW',
    });
  });

  it('updates a feedback item and reloads the list', async () => {
    const store = useAdminFeedbackStore();

    const result = await store.update('feedback-1', {
      status: 'RESOLVED',
      adminComment: 'Готово',
    });

    expect(result).toBe(true);
    expect(mockedUpdate).toHaveBeenCalledWith('feedback-1', {
      status: 'RESOLVED',
      adminComment: 'Готово',
    });
    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('обновлено');
    expect(store.saving).toBe(false);
  });

  it('deletes a feedback item and reloads the list', async () => {
    const store = useAdminFeedbackStore();

    const result = await store.remove('feedback-1');

    expect(result).toBe(true);
    expect(mockedDelete).toHaveBeenCalledWith('feedback-1');
    expect(mockedList).toHaveBeenCalledTimes(1);
    expect(useUiStore().alerts.at(-1)?.message).toContain('удалено');
  });

  it('reports failures and resets state', async () => {
    const store = useAdminFeedbackStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    mockedUpdate.mockRejectedValueOnce(new Error('offline'));

    await expect(
      store.update('feedback-1', { status: 'RESOLVED' }),
    ).resolves.toBe(false);
    expect(fail).toHaveBeenCalledWith('offline');

    store.search = 'фон';
    store.category = 'IDEA';
    store.status = 'NEW';
    store.reset();

    expect(store.items).toEqual([]);
    expect(store.pagination).toBeNull();
    expect(store.page).toBe(1);
    expect(store.search).toBe('');
    expect(store.category).toBeNull();
    expect(store.status).toBeNull();
  });
});
