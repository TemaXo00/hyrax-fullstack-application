<script setup lang="ts">
import { useThemeStore } from '@org/api-client';

import AppIcon from './AppIcon.vue';

withDefaults(
  defineProps<{
    size?: 'sm' | 'md';
    label?: boolean;
  }>(),
  { size: 'sm', label: false },
);

const theme = useThemeStore();
</script>

<template>
  <button
    type="button"
    class="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-paper/80 font-semibold text-ink/75 transition hover:bg-paper hover:text-ink"
    :class="size === 'sm' ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-sm'"
    :aria-label="
      theme.isDark ? 'Включить светлую тему' : 'Включить тёмную тему'
    "
    :title="theme.isDark ? 'Светлая тема' : 'Тёмная тема'"
    @click="theme.toggle()"
  >
    <AppIcon :name="theme.isDark ? 'sun' : 'moon'" :size="15" />
    <span v-if="label">{{
      theme.isDark ? 'Светлая тема' : 'Тёмная тема'
    }}</span>
  </button>
</template>
