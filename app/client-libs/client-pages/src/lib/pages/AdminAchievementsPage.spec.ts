import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';

import AdminAchievementsPage from './AdminAchievementsPage.vue';

const mocks = vi.hoisted(() => ({
  store: null as null | Record<string, unknown>,
  uploadImage: vi.fn(),
  resetImageUpload: vi.fn(),
}));

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    useAdminAchievementsStore: () => mocks.store,
  };
});

vi.mock('@org/client-composables', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@org/client-composables')>();

  return {
    ...actual,
    useImageUpload: () => ({
      uploading: ref(false),
      error: ref<string | null>(null),
      upload: mocks.uploadImage,
      reset: mocks.resetImageUpload,
    }),
  };
});

const achievement = {
  id: 'achievement-1',
  code: 'FIRST_CLICK',
  title: 'Первый клик',
  description: 'Кликните по питомцу',
  imageId: null,
  conditionType: 'TOTAL_CLICKS',
  conditionTypeLabel: 'Всего кликов',
  conditionValue: 1,
  rewardCoins: 50,
  createdAt: '2026-12-14T10:00:00.000Z',
  updatedAt: '2026-12-14T10:00:00.000Z',
};

function createStore() {
  return {
    items: ref([achievement]),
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
    create: vi.fn().mockResolvedValue(true),
    update: vi.fn().mockResolvedValue(true),
    remove: vi.fn().mockResolvedValue(true),
    setPage: vi.fn(),
    setSearch: vi.fn(),
    setCondition: vi.fn(),
  };
}

function store() {
  return mocks.store as {
    items: { value: (typeof achievement)[] };
    pagination: { value: { totalPages: number } };
    loading: { value: boolean };
    load: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    remove: ReturnType<typeof vi.fn>;
    setPage: ReturnType<typeof vi.fn>;
    setSearch: ReturnType<typeof vi.fn>;
    setCondition: ReturnType<typeof vi.fn>;
  };
}

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mocks.store = createStore();
  mocks.uploadImage.mockResolvedValue('file-1');
  document.body.innerHTML = '';
});

function mountPage() {
  return mount(AdminAchievementsPage, {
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

describe('AdminAchievementsPage', () => {
  it('loads achievements and renders cards', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(store().load).toHaveBeenCalledTimes(1);
    expect(wrapper.text()).toContain('Первый клик');
    expect(wrapper.text()).toContain('FIRST_CLICK');
    expect(wrapper.text()).toContain('Кликните по питомцу');
    expect(wrapper.text()).toContain('Всего кликов');
    expect(wrapper.text()).toContain('Порог: 1');
    expect(wrapper.text()).toContain('50');
  });

  it('filters by condition and search', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Серия входов')
      ?.trigger('click');

    expect(store().setCondition).toHaveBeenCalledWith('STREAK');

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Все')
      ?.trigger('click');

    expect(store().setCondition).toHaveBeenCalledWith(null);

    await wrapper.get('input[type="search"]').setValue('перв');
    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Найти')
      ?.trigger('click');

    expect(store().setSearch).toHaveBeenCalledWith('перв');
  });

  it('creates an achievement from the modal', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Создать');

    const modal = dialog();
    const textInputs =
      modal.querySelectorAll<HTMLInputElement>('input[type="text"]');
    const textarea = modal.querySelector('textarea');

    if (!textInputs[0] || !textInputs[1] || !textarea) {
      throw new Error('achievement form is not rendered');
    }

    setValue(textInputs[0], 'NEW_ACHIEVEMENT');
    setValue(textInputs[1], 'Новое достижение');
    setValue(textarea, 'Описание');

    await clickButton(modal, 'Создать');

    expect(store().create).toHaveBeenCalledWith({
      code: 'NEW_ACHIEVEMENT',
      title: 'Новое достижение',
      description: 'Описание',
      imageId: null,
      conditionType: 'TOTAL_CLICKS',
      conditionValue: 1,
      rewardCoins: 0,
    });
  });

  it('shows validation errors and blocks an invalid submit', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Создать');

    const modal = dialog();

    await clickButton(modal, 'Создать');

    expect(modal.textContent).toContain('не короче 3 символов');
    expect(modal.textContent).toContain('Укажите название достижения');
    expect(store().create).not.toHaveBeenCalled();
  });

  it('edits an existing achievement', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Изменить');

    const modal = dialog();

    expect(modal.textContent).toContain('Редактирование достижения');

    const numbers = modal.querySelectorAll<HTMLInputElement>(
      'input[type="number"]',
    );
    const select = modal.querySelector('select');

    if (!numbers[1] || !select) {
      throw new Error('achievement form is not rendered');
    }

    setValue(select, 'STREAK');
    setValue(numbers[1], '100');

    await clickButton(modal, 'Сохранить');

    expect(store().update).toHaveBeenCalledWith(
      'achievement-1',
      expect.objectContaining({
        conditionType: 'STREAK',
        rewardCoins: 100,
      }),
    );
  });

  it('deletes an achievement after confirmation', async () => {
    const wrapper = mountPage();
    await flushPromises();

    await clickButton(wrapper.element, 'Удалить');

    const modal = dialog();

    expect(modal.textContent).toContain('Удалить достижение?');

    await clickButton(modal, 'Удалить');

    expect(store().remove).toHaveBeenCalledWith('achievement-1');
  });

  it('renders the empty state and a loading skeleton', async () => {
    mocks.store = { ...createStore(), items: ref([]) };

    const empty = mountPage();
    await flushPromises();

    expect(empty.text()).toContain('Достижений пока нет');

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
