import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AdminLogsPage from './AdminLogsPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useAdminUsersStore: () => mocks.store,
  };
});

const logs = [
  {
    id: 'log-1',
    action: 'FEEDBACK_UPDATED',
    admin: { id: 'admin-1', nickname: 'admin' },
    targetUser: { id: 'user-1', nickname: 'joe_doe' },
    details: {
      feedbackId: 'feedback-1',
      status: 'RESOLVED',
      hasComment: true,
      assignedAdminId: 'admin-1',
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
];

function createStore() {
  return {
    logs: ref(logs),
    logsLoading: ref(false),
    loadLogs: vi.fn(),
  };
}

function store() {
  return mocks.store as {
    logs: { value: typeof logs };
    logsLoading: { value: boolean };
    loadLogs: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
});

function mountPage() {
  return mount(AdminLogsPage, {
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

describe('AdminLogsPage', () => {
  it('loads the journal and renders who did what', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(store().loadLogs).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Обработка обращения');
    expect(wrapper.text()).toContain('admin');
    expect(wrapper.text()).toContain('joe_doe');
    expect(wrapper.text()).toContain('Обращение: feedback-1');
    expect(wrapper.text()).toContain('Статус: RESOLVED');
    expect(wrapper.text()).toContain('С комментарием: да');
    expect(wrapper.text()).toContain('Администратор: admin-1');
    expect(wrapper.text()).toContain('Блокировка пользователя');
  });

  it('renders the empty state', async () => {
    mocks.store = { ...createStore(), logs: ref([]) };

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Журнал пуст');
  });

  it('renders a loading skeleton', () => {
    mocks.store = {
      ...createStore(),
      logs: ref([]),
      logsLoading: ref(true),
    };

    const wrapper = mountPage();

    expect(wrapper.findAll('.animate-pulse')).toHaveLength(6);
  });

  it('reloads the journal on demand', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обновить')
      ?.trigger('click');

    expect(store().loadLogs).toHaveBeenCalledTimes(2);
  });
});
