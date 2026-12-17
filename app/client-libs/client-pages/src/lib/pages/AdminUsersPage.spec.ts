import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AdminUsersPage from './AdminUsersPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
  auth: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useAdminUsersStore: () => mocks.store,
    useAuthStore: () => mocks.auth,
  };
});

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
    lastLoginAt: '2026-12-14T12:00:00.000Z',
  },
  {
    id: 'admin-1',
    nickname: 'admin',
    role: 'ADMIN',
    roleLabel: 'Администратор',
    isBlocked: false,
    blockReason: null,
    blockedUntil: null,
    createdAt: '2026-12-13T10:00:00.000Z',
    lastLoginAt: '2026-12-14T12:00:00.000Z',
  },
  {
    id: 'user-2',
    nickname: 'blocked_user',
    role: 'PLAYER',
    roleLabel: 'Игрок',
    isBlocked: true,
    blockReason: 'Нарушение правил',
    blockedUntil: '2026-12-21T10:00:00.000Z',
    createdAt: '2026-12-12T10:00:00.000Z',
    lastLoginAt: '2026-12-14T12:00:00.000Z',
  },
];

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
];

function createStore() {
  return {
    items: ref(users),
    pagination: ref({
      page: 1,
      limit: 10,
      total: 3,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    }),
    page: ref(1),
    loading: ref(false),
    saving: ref(false),
    sessions: ref(sessions),
    sessionsLoading: ref(false),
    load: vi.fn(),
    block: vi.fn().mockResolvedValue(true),
    unblock: vi.fn().mockResolvedValue(true),
    changeRole: vi.fn().mockResolvedValue(true),
    loadSessions: vi.fn().mockResolvedValue(undefined),
    revokeSessions: vi.fn().mockResolvedValue(true),
    setPage: vi.fn(),
    setSearch: vi.fn(),
    setRole: vi.fn(),
    setIsBlocked: vi.fn(),
  };
}

function store() {
  return mocks.store as {
    items: { value: typeof users };
    pagination: { value: { totalPages: number } };
    loading: { value: boolean };
    saving: { value: boolean };
    sessions: { value: typeof sessions };
    sessionsLoading: { value: boolean };
    load: ReturnType<typeof vi.fn>;
    block: ReturnType<typeof vi.fn>;
    unblock: ReturnType<typeof vi.fn>;
    changeRole: ReturnType<typeof vi.fn>;
    loadSessions: ReturnType<typeof vi.fn>;
    revokeSessions: ReturnType<typeof vi.fn>;
    setPage: ReturnType<typeof vi.fn>;
    setSearch: ReturnType<typeof vi.fn>;
    setRole: ReturnType<typeof vi.fn>;
    setIsBlocked: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
  mocks.auth = { user: ref({ id: 'admin-1', nickname: 'admin' }) };
  document.body.innerHTML = '';
});

function mountPage() {
  return mount(AdminUsersPage, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

function dialog(): HTMLElement {
  const element = document.body.querySelector<HTMLElement>('[role="dialog"]');

  if (!element) {
    throw new Error('dialog is not rendered');
  }

  return element;
}

function findButton(root: ParentNode, label: string): HTMLButtonElement {
  const button = [...root.querySelectorAll('button')].find(
    (item) => item.textContent?.trim() === label,
  );

  if (!button) {
    throw new Error(`button "${label}" is not found`);
  }

  return button;
}

async function clickButton(root: ParentNode, label: string): Promise<void> {
  findButton(root, label).click();
  await flushPromises();
}

function setValue(
  element: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string,
): void {
  element.value = value;
  element.dispatchEvent(new Event('input'));
  element.dispatchEvent(new Event('change'));
}

describe('AdminUsersPage', () => {
  it('loads users and renders roles, self marker and blocked details', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(store().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('joe_doe');
    expect(wrapper.text()).toContain('Игрок');
    expect(wrapper.text()).toContain('Администратор');
    expect(wrapper.text()).toContain('Это вы');
    expect(wrapper.text()).toContain('Заблокирован');
    expect(wrapper.text()).toContain('Причина: Нарушение правил');
    expect(wrapper.text()).toContain('Активен');
  });

  it('disables role and block actions for the current admin', async () => {
    const wrapper = mountPage();
    await flushPromises();

    const row = wrapper
      .findAll('.divide-y > div')
      .find((item) => item.text().includes('admin'));

    const buttons = row?.findAll('button') ?? [];
    const role = buttons.find((button) => button.text() === 'Роль');
    const block = buttons.find((button) => button.text() === 'Заблокировать');

    expect(role?.attributes('disabled')).toBeDefined();
    expect(block?.attributes('disabled')).toBeDefined();
  });

  it('applies search and filters', async () => {
    const wrapper = mountPage();
    await flushPromises();

    const search = wrapper.get('input[type="search"]');
    await search.setValue('joe');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Найти')
      ?.trigger('click');

    expect(store().setSearch).toHaveBeenCalledWith('joe');

    const selects = wrapper.findAll('select');

    await selects[0]?.setValue('ADMIN');
    expect(store().setRole).toHaveBeenCalledWith('ADMIN');

    await selects[1]?.setValue('BLOCKED');
    expect(store().setIsBlocked).toHaveBeenCalledWith(true);

    await selects[1]?.setValue('ACTIVE');
    expect(store().setIsBlocked).toHaveBeenCalledWith(false);

    await selects[0]?.setValue('ALL');
    expect(store().setRole).toHaveBeenCalledWith(null);
  });

  it('blocks a user after validating the reason', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Заблокировать');

    const modal = dialog();

    await clickButton(modal, 'Заблокировать');

    expect(modal.textContent).toContain('не короче 3 символов');
    expect(store().block).not.toHaveBeenCalled();

    const textarea = modal.querySelector('textarea');

    if (!textarea) {
      throw new Error('reason textarea is not rendered');
    }

    setValue(textarea, 'Нарушение правил');
    await clickButton(modal, 'Заблокировать');

    expect(store().block).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({
        blockReason: 'Нарушение правил',
        blockedUntil: expect.any(String),
      }),
    );
  });

  it('rejects a non-positive block duration', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Заблокировать');

    const modal = dialog();
    const textarea = modal.querySelector<HTMLTextAreaElement>('textarea');
    const days = modal.querySelector<HTMLInputElement>('input[type="number"]');

    if (!textarea || !days) {
      throw new Error('block form is not rendered');
    }

    setValue(textarea, 'Нарушение правил');
    setValue(days, '');
    await clickButton(modal, 'Заблокировать');

    expect(modal.textContent).toContain('не меньше одного дня');
    expect(store().block).not.toHaveBeenCalled();
  });

  it('unblocks a blocked user', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Разблокировать');

    expect(store().unblock).toHaveBeenCalledWith('user-2');
  });

  it('changes the user role', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Роль');

    const modal = dialog();
    const select = modal.querySelector('select');

    if (!select) {
      throw new Error('role select is not rendered');
    }

    setValue(select, 'ADMIN');
    await clickButton(modal, 'Сохранить');

    expect(store().changeRole).toHaveBeenCalledWith('user-1', 'ADMIN');
  });

  it('loads and revokes user sessions', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Сессии');

    expect(store().loadSessions).toHaveBeenCalledWith('user-1');

    const modal = dialog();

    expect(modal.textContent).toContain('Ноутбук');
    expect(modal.textContent).toContain('Без названия');
    expect(modal.textContent).toContain('Текущая');

    await clickButton(modal, 'Отозвать все сессии');

    expect(store().revokeSessions).toHaveBeenCalledWith('user-1');
  });

  it('renders the sessions empty and loading states', async () => {
    mocks.store = { ...createStore(), sessions: ref([]) };

    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Сессии');

    expect(dialog().textContent).toContain('Сессий нет');

    document.body.innerHTML = '';
    mocks.store = {
      ...createStore(),
      sessions: ref([]),
      sessionsLoading: ref(true),
    };

    const loadingWrapper = mountPage();
    await flushPromises();

    await clickButton(loadingWrapper.element, 'Сессии');

    expect(dialog().querySelectorAll('.animate-pulse')).toHaveLength(3);
  });

  it('renders the empty state and a loading skeleton', async () => {
    mocks.store = { ...createStore(), items: ref([]) };

    const empty = mountPage();
    await flushPromises();

    expect(empty.text()).toContain('Пользователи не найдены');

    mocks.store = {
      ...createStore(),
      items: ref([]),
      loading: ref(true),
    };

    const loading = mountPage();

    expect(loading.findAll('.animate-pulse')).toHaveLength(4);
  });

  it('changes pages through the pager', async () => {
    mocks.store = {
      ...createStore(),
      pagination: ref({
        page: 1,
        limit: 10,
        total: 20,
        totalPages: 2,
        hasNext: true,
        hasPrev: false,
      }),
    };

    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .get('button[aria-label="Следующая страница"]')
      .trigger('click');

    expect(store().setPage).toHaveBeenCalledWith(2);
  });
});
