import {
  createFeedback,
  getApiErrorMessage,
  getMyFeedback,
} from '@org/api-client';
import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import FeedbackPage from './FeedbackPage.vue';

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    createFeedback: vi.fn(),
    getMyFeedback: vi.fn(),
    getApiErrorMessage: vi.fn(),
  };
});

const mockedCreate = vi.mocked(createFeedback);
const mockedHistory = vi.mocked(getMyFeedback);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

const emptyHistory = {
  feedback: [],
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedHistory.mockResolvedValue(emptyHistory as never);
});

function mountPage() {
  return mount(FeedbackPage, {
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

describe('FeedbackPage', () => {
  it('loads the user feedback history on mount', async () => {
    mountPage();
    await flushPromises();

    expect(mockedHistory).toHaveBeenCalledWith({ page: 1, limit: 20 });
  });

  it('validates the message before submitting', async () => {
    const wrapper = mountPage();

    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain(
      'Опишите обращение минимум на 10 символов.',
    );
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('submits a feedback request without a contact', async () => {
    mockedCreate.mockResolvedValue({
      id: 'feedback-1',
      statusLabel: 'Новое',
    } as never);

    const wrapper = mountPage();

    await wrapper.get('textarea').setValue('Хочется больше фонов и шляп.');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      category: 'IDEA',
      message: 'Хочется больше фонов и шляп.',
      contact: null,
    });
    expect(wrapper.text()).toContain('Спасибо!');
    expect(wrapper.text()).toContain('Новое');
    expect(mockedHistory).toHaveBeenCalledTimes(2);
  });

  it('sends a trimmed contact when provided', async () => {
    mockedCreate.mockResolvedValue({
      id: 'feedback-2',
      statusLabel: 'Новое',
    } as never);

    const wrapper = mountPage();
    const contact = wrapper.get('input[type="text"]');

    await wrapper.get('textarea').setValue('Позвоните мне, пожалуйста.');
    await contact.setValue('  user@example.com  ');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      category: 'IDEA',
      message: 'Позвоните мне, пожалуйста.',
      contact: 'user@example.com',
    });
  });

  it('switches the category and shows the server error', async () => {
    mockedCreate.mockRejectedValue(new Error('offline'));
    mockedErrorMessage.mockReturnValue('Сервис недоступен.');

    const wrapper = mountPage();

    await wrapper
      .findAll('button')
      .find((button) => button.text() === 'Ошибка')
      ?.trigger('click');
    await wrapper.get('textarea').setValue('Не работает кнопка кормления.');
    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(mockedCreate).toHaveBeenCalledWith({
      category: 'BUG',
      message: 'Не работает кнопка кормления.',
      contact: null,
    });
    expect(wrapper.text()).toContain('Сервис недоступен.');
    expect(wrapper.text()).not.toContain('Спасибо!');
  });

  it('renders the user feedback with status and admin comment', async () => {
    mockedHistory.mockResolvedValue({
      feedback: [
        {
          id: 'feedback-3',
          category: 'BUG',
          categoryLabel: 'Ошибка',
          message: 'Ломается кормление',
          status: 'RESOLVED',
          statusLabel: 'Решено',
          adminComment: 'Исправили в обновлении',
          contact: null,
          createdAt: '2026-12-14T10:00:00.000Z',
          updatedAt: '2026-12-14T10:00:00.000Z',
          user: null,
          assignedAdmin: null,
          assignedAdminId: null,
          adminId: null,
        },
      ],
      pagination: {
        page: 1,
        limit: 20,
        total: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      },
    } as never);

    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain('Мои обращения');
    expect(wrapper.text()).toContain('Ломается кормление');
    expect(wrapper.text()).toContain('Решено');
    expect(wrapper.text()).toContain('Исправили в обновлении');
  });

  it('shows the empty history message', async () => {
    const wrapper = mountPage();
    await flushPromises();

    expect(wrapper.text()).toContain(
      'Здесь появятся ваши обращения и статусы их рассмотрения.',
    );
  });
});
