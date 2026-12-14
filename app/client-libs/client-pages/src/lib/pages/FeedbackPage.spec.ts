import { createFeedback, getApiErrorMessage } from '@org/api-client';
import { RouterLinkStub, flushPromises, mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import FeedbackPage from './FeedbackPage.vue';

vi.mock('@org/api-client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@org/api-client')>();

  return {
    ...actual,
    createFeedback: vi.fn(),
    getApiErrorMessage: vi.fn(),
  };
});

const mockedCreate = vi.mocked(createFeedback);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
});

function mountPage() {
  return mount(FeedbackPage, {
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
}

describe('FeedbackPage', () => {
  it('validates the message before submitting', async () => {
    const wrapper = mountPage();

    await wrapper.get('form').trigger('submit');
    await flushPromises();

    expect(wrapper.text()).toContain(
      'Опишите обращение минимум на 10 символов.',
    );
    expect(mockedCreate).not.toHaveBeenCalled();
  });

  it('submits a feedback request and shows the confirmation', async () => {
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
    });
    expect(wrapper.text()).toContain('Спасибо!');
    expect(wrapper.text()).toContain('Новое');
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
    });
    expect(wrapper.text()).toContain('Сервис недоступен.');
    expect(wrapper.text()).not.toContain('Спасибо!');
  });
});
