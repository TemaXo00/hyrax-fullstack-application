import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import ImagePicker from './ImagePicker.vue';

const createObjectUrl = vi.fn(() => 'blob:preview');
const revokeObjectUrl = vi.fn();

beforeEach(() => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: createObjectUrl,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: revokeObjectUrl,
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

function imageFile(name = 'pet.png'): File {
  return new File(['image'], name, { type: 'image/png' });
}

function selectFile(
  wrapper: ReturnType<typeof mount>,
  file: File,
): Promise<void> {
  const input = wrapper.get('input[type="file"]');

  Object.defineProperty(input.element, 'files', {
    configurable: true,
    value: [file],
  });

  return input.trigger('change');
}

describe('ImagePicker', () => {
  it('shows the preview of the selected file id', () => {
    const wrapper = mount(ImagePicker, {
      props: { modelValue: 'file-1' },
    });

    expect(wrapper.get('img').attributes('src')).toBe(
      '/api/files/file-1/content',
    );
  });

  it('emits the selected file and shows a local preview', async () => {
    const wrapper = mount(ImagePicker, { props: { modelValue: null } });
    const file = imageFile();

    await selectFile(wrapper, file);

    expect(wrapper.emitted('select')).toEqual([[file]]);
    expect(createObjectUrl).toHaveBeenCalledWith(file);
    expect(wrapper.get('img').attributes('src')).toBe('blob:preview');
  });

  it('rejects unsupported files with a readable error', async () => {
    const wrapper = mount(ImagePicker, { props: { modelValue: null } });

    await selectFile(
      wrapper,
      new File(['text'], 'notes.txt', { type: 'text/plain' }),
    );

    expect(wrapper.emitted('error')).toEqual([
      ['Поддерживаются только изображения PNG, JPEG, WebP и GIF.'],
    ]);
    expect(wrapper.emitted('select')).toBeUndefined();
  });

  it('removes the image', async () => {
    const wrapper = mount(ImagePicker, {
      props: { modelValue: 'file-1' },
    });

    const removeButton = wrapper
      .findAll('button')
      .find((button) => button.text() === 'Убрать');

    await removeButton?.trigger('click');

    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
    expect(wrapper.emitted('remove')).toHaveLength(1);
    expect(revokeObjectUrl).not.toHaveBeenCalled();
  });

  it('renders an upload error and disables actions while uploading', () => {
    const wrapper = mount(ImagePicker, {
      props: {
        modelValue: null,
        error: 'Файл больше 5 МБ.',
        uploading: true,
      },
    });

    expect(wrapper.text()).toContain('Файл больше 5 МБ.');
    expect(wrapper.text()).toContain('Загрузка…');
    expect(
      wrapper.get('input[type="file"]').attributes('disabled'),
    ).toBeDefined();
  });
});
