import { readStoredString, writeStoredString } from '@org/client-core';
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export const THEMES = ['light', 'dark'] as const;

export type AppTheme = (typeof THEMES)[number];

const THEME_KEY = 'hyrax.theme';

function isTheme(value: string): value is AppTheme {
  return THEMES.includes(value as AppTheme);
}

function detectTheme(): AppTheme {
  const stored = readStoredString(THEME_KEY, '');

  if (isTheme(stored)) {
    return stored;
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }

  return 'light';
}

function applyTheme(theme: AppTheme): void {
  if (typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;

  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;
}

export const useThemeStore = defineStore('theme', () => {
  const theme = ref<AppTheme>(detectTheme());
  const isDark = computed(() => theme.value === 'dark');

  applyTheme(theme.value);

  function setTheme(next: AppTheme): void {
    theme.value = next;
    writeStoredString(THEME_KEY, next);
    applyTheme(next);
  }

  function toggle(): void {
    setTheme(isDark.value ? 'light' : 'dark');
  }

  return { theme, isDark, setTheme, toggle };
});
