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
  };
});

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
};

function createStore() {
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
  setActivePinia(createPinia());
  mocks.store = createStore();
  document.body.innerHTML = '';
});

function mountPage() {
  return mount(AdminFeedbackPage, {
    attachTo: document.body,
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

describe('AdminFeedbackPage', () => {
  it('loads feedback and renders the list', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(
      (mocks.store as { load: ReturnType<typeof vi.fn> }).load,
    ).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Хочется больше фонов');
    expect(wrapper.text()).toContain('joe_doe');
    expect(wrapper.text()).toContain('Идея');
    expect(wrapper.text()).toContain('Новое');
  });

  it('applies search and filters through the store', async () => {
    const wrapper = mountPage();
    const store = mocks.store as {
      setSearch: ReturnType<typeof vi.fn>;
      setCategory: ReturnType<typeof vi.fn>;
      setStatus: ReturnType<typeof vi.fn>;
    };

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

  it('opens the processing dialog and updates the feedback', async () => {
    const wrapper = mountPage();
    const store = mocks.store as {
      update: ReturnType<typeof vi.fn>;
    };

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Обработать')
      ?.trigger('click');
    await flushPromises();

    expect(document.body.textContent).toContain('Обработка обращения');

    const dialog = document.body.querySelector('[role="dialog"]');
    const comment = dialog?.querySelector('textarea');
    const status = dialog?.querySelector('select');

    if (!comment || !status) {
      throw new Error('dialog fields are not rendered');
    }

    (comment as HTMLTextAreaElement).value = 'Взяли в работу';
    comment.dispatchEvent(new Event('input'));
    (status as HTMLSelectElement).value = 'IN_PROGRESS';
    status.dispatchEvent(new Event('change'));

    const submit = [...document.body.querySelectorAll('button')].find(
      (button) => button.textContent?.trim() === 'Сохранить',
    );

    submit?.click();
    await flushPromises();

    expect(store.update).toHaveBeenCalledWith('feedback-1', {
      status: 'IN_PROGRESS',
      adminComment: 'Взяли в работу',
    });
  });
});
