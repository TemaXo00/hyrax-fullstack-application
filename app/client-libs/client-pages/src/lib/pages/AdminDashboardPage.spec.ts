import { flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AdminDashboardPage from './AdminDashboardPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useAdminStatsStore: () => mocks.store,
  };
});

const stats = {
  users: 10,
  admins: 2,
  blockedUsers: 1,
  achievements: 7,
  pets: 4,
  recentLogs: [
    {
      id: 'log-1',
      action: 'FEEDBACK_UPDATED',
      admin: { id: 'admin-1', nickname: 'admin' },
      targetUser: { id: 'user-1', nickname: 'joe_doe' },
      details: {
        feedbackId: 'feedback-1',
        status: 'RESOLVED',
        ignored: null,
      },
      createdAt: '2026-12-14T10:00:00.000Z',
    },
    {
      id: 'log-2',
      action: 'USER_BLOCKED',
      admin: { id: 'admin-1', nickname: 'admin' },
      targetUser: null,
      details: null,
      createdAt: '2026-12-14T11:00:00.000Z',
    },
  ],
};

function createStore() {
  return {
    stats: ref<typeof stats | null>(stats),
    loading: ref(false),
    load: vi.fn(),
  };
}

function store() {
  return mocks.store as {
    stats: { value: typeof stats | null };
    loading: { value: boolean };
    load: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
});

function mountPage() {
  return mount(AdminDashboardPage);
}

describe('AdminDashboardPage', () => {
  it('loads the stats and renders the cards and recent actions', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(store().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Пользователи');
    expect(wrapper.text()).toContain('Администраторы');
    expect(wrapper.text()).toContain('Заблокированы');
    expect(wrapper.text()).toContain('Достижения');
    expect(wrapper.text()).toContain('Питомцы');
    expect(wrapper.text()).toContain('2 записей');
    expect(wrapper.text()).toContain('Обработка обращения');
    expect(wrapper.text()).toContain('admin');
    expect(wrapper.text()).toContain('joe_doe');
    expect(wrapper.text()).toContain('feedbackId: feedback-1');
    expect(wrapper.text()).toContain('status: RESOLVED');
    expect(wrapper.text()).not.toContain('ignored');
    expect(wrapper.text()).toContain('Блокировка пользователя');
  });

  it('reloads the stats on demand', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обновить')
      ?.trigger('click');

    expect(store().load).toHaveBeenCalledTimes(2);
  });

  it('renders zero defaults without stats and the empty journal', async () => {
    mocks.store = { ...createStore(), stats: ref(null) };

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('0 записей');
    expect(wrapper.text()).toContain('Журнал пуст');
    expect(wrapper.findAll('.tabular-nums').map((node) => node.text())).toEqual(
      ['0', '0', '0', '0', '0'],
    );
  });

  it('renders a loading skeleton before stats arrive', () => {
    mocks.store = {
      ...createStore(),
      stats: ref(null),
      loading: ref(true),
    };

    const wrapper = mountPage();

    expect(wrapper.findAll('.animate-pulse')).toHaveLength(4);
  });
});
