import { getAdminUsers, useAuthStore } from '@org/api-client';
import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AdminFeedbackPage from './AdminFeedbackPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useAdminFeedbackStore: () => mocks.store,
    getAdminUsers: vi.fn(),
  };
});

const mockedAdminUsers = vi.mocked(getAdminUsers);

const baseFeedback = {
  id: 'feedback-1',
  user: { id: 'user-1', nickname: 'joe_doe' },
  category: 'IDEA',
  categoryLabel: 'Идея',
  message: 'Хочется больше фонов',
  status: 'NEW',
  statusLabel: 'Новое',
  adminComment: null,
  contact: null,
  assignedAdminId: null,
  assignedAdmin: null,
  adminId: null,
  createdAt: '2026-12-14T10:00:00.000Z',
  updatedAt: '2026-12-14T10:00:00.000Z',
};

function createStore(feedback: Record<string, unknown> = baseFeedback) {
  return {
    items: ref([feedback]),
    pagination: ref({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    }),
    page: ref(1),
    loading: ref(false),
    saving: ref(false),
    load: vi.fn(),
    update: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    setPage: vi.fn(),
    setSearch: vi.fn(),
    setCategory: vi.fn(),
    setStatus: vi.fn(),
  };
}

beforeEach(() => {
  const pinia = createPinia();

  setActivePinia(pinia);
  useAuthStore().user = {
    id: 'admin-1',
    nickname: 'admin',
    role: 'ADMIN',
  } as never;
  mocks.store = createStore();
  mockedAdminUsers.mockResolvedValue({
    users: [
      { id: 'admin-1', nickname: 'admin' },
      { id: 'admin-2', nickname: 'second' },
    ],
    pagination: {
      page: 1,
      limit: 100,
      total: 2,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
  } as never);
  document.body.innerHTML = '';
  vi.clearAllMocks();
});

function mountPage() {
  return mount(AdminFeedbackPage, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

function getStore() {
  return mocks.store as {
    load: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    setSearch: ReturnType<typeof vi.fn>;
    setCategory: ReturnType<typeof vi.fn>;
    setStatus: ReturnType<typeof vi.fn>;
  };
}

describe('AdminFeedbackPage', () => {
  it('loads feedback and renders the list with contact and assignee', async () => {
    mocks.store = createStore({
      ...baseFeedback,
      contact: 'user@example.com',
      assignedAdminId: 'admin-1',
      assignedAdmin: { id: 'admin-1', nickname: 'admin' },
    });

    const wrapper = mountPage();
    await flushPromises();

    expect(getStore().load).toHaveBeenCalledTimes(1);
    expect(mockedAdminUsers).toHaveBeenCalledWith({
      page: 1,
      limit: 100,
      role: 'ADMIN',
    });
    expect(wrapper.text()).toContain('Хочется больше фонов');
    expect(wrapper.text()).toContain('joe_doe');
    expect(wrapper.text()).toContain('Идея');
    expect(wrapper.text()).toContain('Новое');
    expect(wrapper.text()).toContain('user@example.com');
    expect(wrapper.text()).toContain('Назначено: admin');
  });

  it('applies search and filters through the store', async () => {
    const wrapper = mountPage();
    const store = getStore();

    await wrapper.get('input[type="search"]').setValue('фон');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Найти')
      ?.trigger('click');

    expect(store.setSearch).toHaveBeenCalledWith('фон');

    await wrapper.get('select').setValue('BUG');

    expect(store.setCategory).toHaveBeenCalledWith('BUG');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Решено')
      ?.trigger('click');

    expect(store.setStatus).toHaveBeenCalledWith('RESOLVED');
  });

  it('opens the processing dialog and updates status and assignee', async () => {
    const wrapper = mountPage();
    const store = getStore();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обработать')
      ?.trigger('click');
    await flushPromises();

    expect(document.body.textContent).toContain('Обработка обращения');

    const dialog = document.body.querySelector('[role="dialog"]');
    const comment = dialog?.querySelector('textarea');
    const selects = dialog?.querySelectorAll('select');

    if (!comment || !selects || selects.length < 2) {
      throw new Error('dialog fields are not rendered');
    }

    (comment as HTMLTextAreaElement).value = 'Взяли в работу';
    comment.dispatchEvent(new Event('input'));
    (selects[0] as HTMLSelectElement).value = 'IN_PROGRESS';
    selects[0].dispatchEvent(new Event('change'));
    (selects[1] as HTMLSelectElement).value = 'admin-1';
    selects[1].dispatchEvent(new Event('change'));

    const submit = [...document.body.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Сохранить',
    );

    submit?.click();
    await flushPromises();

    expect(store.update).toHaveBeenCalledWith('feedback-1', {
      status: 'IN_PROGRESS',
      adminComment: 'Взяли в работу',
      assignedAdminId: 'admin-1',
    });
  });

  it('locks closed feedback', async () => {
    mocks.store = createStore({
      ...baseFeedback,
      status: 'RESOLVED',
      statusLabel: 'Решено',
    });

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Обращение закрыто');

    const process = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обработать');

    expect(process?.attributes('disabled')).toBeDefined();
  });

  it('locks feedback assigned to another administrator', async () => {
    mocks.store = createStore({
      ...baseFeedback,
      assignedAdminId: 'admin-2',
      assignedAdmin: { id: 'admin-2', nickname: 'second' },
    });

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Назначено на second');

    const process = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обработать');

    expect(process?.attributes('disabled')).toBeDefined();
  });

  it('allows processing feedback assigned to the current admin', async () => {
    mocks.store = createStore({
      ...baseFeedback,
      assignedAdminId: 'admin-1',
      assignedAdmin: { id: 'admin-1', nickname: 'admin' },
    });

    const wrapper = mountPage();
    await flushPromises();

    const process = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обработать');

    expect(process?.attributes('disabled')).toBeUndefined();
  });
});
