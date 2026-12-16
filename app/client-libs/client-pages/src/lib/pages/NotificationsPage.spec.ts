import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import NotificationsPage from './NotificationsPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
  push: vi.fn(),
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useNotificationStore: () => mocks.store,
  };
});

vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-router')>();

  return { ...actual, useRouter: () => ({ push: mocks.push }) };
});

const notifications = [
  {
    id: 'n-1',
    type: 'SYSTEM',
    typeLabel: 'Система',
    title: 'Добро пожаловать',
    message: 'Рады видеть',
    link: null,
    isRead: false,
    createdAt: '2026-12-14T10:00:00.000Z',
  },
  {
    id: 'n-2',
    type: 'PAYMENT',
    typeLabel: 'Покупки',
    title: 'Покупка',
    message: 'Начислено 500 монет',
    link: '/shop',
    isRead: false,
    createdAt: '2026-12-14T11:00:00.000Z',
  },
];

function createStore() {
  return {
    items: ref(notifications),
    pagination: ref({
      page: 1,
      limit: 20,
      total: 2,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    }),
    page: ref(1),
    unreadCount: ref(2),
    loading: ref(false),
    saving: ref(false),
    load: vi.fn(),
    markRead: vi.fn().mockResolvedValue(true),
    markAllRead: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    setPage: vi.fn(),
    setUnreadOnly: vi.fn(),
  };
}

function store() {
  return mocks.store as {
    items: { value: typeof notifications };
    loading: { value: boolean };
    load: ReturnType<typeof vi.fn>;
    markRead: ReturnType<typeof vi.fn>;
    markAllRead: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    setPage: ReturnType<typeof vi.fn>;
    setUnreadOnly: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
  mocks.push.mockResolvedValue(undefined);
});

function mountPage() {
  return mount(NotificationsPage, {
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

describe('NotificationsPage', () => {
  it('loads notifications and renders unread markers', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(store().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Добро пожаловать');
    expect(wrapper.text()).toContain('Начислено 500 монет');
    expect(wrapper.text()).toContain('Непрочитанных: 2');
    expect(wrapper.text()).toContain('Новое');
  });

  it('filters unread notifications through the store', async () => {
    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Непрочитанные')
      ?.trigger('click');

    expect(store().setUnreadOnly).toHaveBeenCalledWith(true);

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Все')
      ?.trigger('click');

    expect(store().setUnreadOnly).toHaveBeenCalledWith(false);
  });

  it('marks a notification as read and opens its link', async () => {
    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Открыть')
      ?.trigger('click');
    await flushPromises();

    expect(store().markRead).toHaveBeenCalledWith('n-2');
    expect(mocks.push).toHaveBeenCalledWith('/shop');
  });

  it('marks and removes notifications', async () => {
    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Прочитано')
      ?.trigger('click');

    expect(store().markRead).toHaveBeenCalledWith('n-1');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Удалить')
      ?.trigger('click');

    expect(store().remove).toHaveBeenCalledWith('n-1');
  });

  it('marks all notifications as read from the header action', async () => {
    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Прочитать все')
      ?.trigger('click');

    expect(store().markAllRead).toHaveBeenCalledTimes(1);
  });

  it('renders the empty state', async () => {
    mocks.store = { ...createStore(), items: ref([]) };

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Уведомлений нет');
  });

  it('renders a loading skeleton', () => {
    mocks.store = {
      ...createStore(),
      loading: ref(true),
      items: ref([]),
    };

    const wrapper = mountPage();

    expect(wrapper.findAll('.animate-pulse')).toHaveLength(5);
  });

  it('changes the page through the pager', async () => {
    mocks.store = {
      ...createStore(),
      pagination: ref({
        page: 1,
        limit: 20,
        total: 30,
        totalPages: 2,
        hasNext: true,
        hasPrev: false,
      }),
    };

    const wrapper = mountPage();

    await wrapper
      .get('button[aria-label="Следующая страница"]')
      .trigger('click');

    expect(store().setPage).toHaveBeenCalledWith(2);
  });
});
