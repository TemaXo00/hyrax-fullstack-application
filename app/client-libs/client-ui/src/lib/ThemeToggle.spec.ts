import { useThemeStore } from '@org/api-client';
import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import ThemeToggle from './ThemeToggle.vue';

beforeEach(() => {
  setActivePinia(createPinia());
  window.localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('ThemeToggle', () => {
  it('switches the document to the dark theme', async () => {
    const wrapper = mount(ThemeToggle);
    const theme = useThemeStore();

    expect(wrapper.text()).not.toContain('Тёмная тема');

    await wrapper.get('button').trigger('click');

    expect(theme.isDark).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('shows the label when requested', () => {
    const wrapper = mount(ThemeToggle, { props: { label: true } });

    expect(wrapper.text()).toContain('Тёмная тема');
  });
});
