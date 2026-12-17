import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it } from 'vitest';

import { useThemeStore } from './theme.store';

beforeEach(() => {
  setActivePinia(createPinia());
  window.localStorage.clear();
  document.documentElement.classList.remove('dark');
  document.documentElement.style.colorScheme = '';
});

describe('theme store', () => {
  it('defaults to the light theme', () => {
    const store = useThemeStore();

    expect(store.theme).toBe('light');
    expect(store.isDark).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('applies and persists the dark theme', () => {
    const store = useThemeStore();

    store.setTheme('dark');

    expect(store.isDark).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(window.localStorage.getItem('hyrax.theme')).toBe('dark');
  });

  it('restores the stored theme', () => {
    window.localStorage.setItem('hyrax.theme', 'dark');

    const store = useThemeStore();

    expect(store.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('toggles between themes', () => {
    const store = useThemeStore();

    store.toggle();
    expect(store.theme).toBe('dark');

    store.toggle();
    expect(store.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
