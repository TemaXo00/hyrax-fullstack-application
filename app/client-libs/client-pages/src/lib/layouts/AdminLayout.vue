<script setup lang="ts">
import { useAuthStore } from '@org/api-client';
import { AppIcon, ThemeToggle } from '@org/client-ui';
import { storeToRefs } from 'pinia';
import { RouterLink, RouterView } from 'vue-router';

const auth = useAuthStore();
const { nickname } = storeToRefs(auth);

const tabs = [
  { to: '/admin', label: 'Статистика', icon: 'chart' as const },
  { to: '/admin/achievements', label: 'Достижения', icon: 'trophy' as const },
  { to: '/admin/shop', label: 'Магазин', icon: 'bag' as const },
  { to: '/admin/daily-rewards', label: 'Награды', icon: 'star' as const },
  { to: '/admin/pets', label: 'Питомцы', icon: 'paw' as const },
  { to: '/admin/users', label: 'Пользователи', icon: 'user' as const },
  { to: '/admin/feedback', label: 'Обращения', icon: 'message' as const },
];
</script>

<template>
  <div class="min-h-screen">
    <header
      class="sticky top-0 z-40 border-b border-ink/10 bg-cream/85 backdrop-blur-md"
    >
      <div
        class="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-3 sm:px-6 lg:flex-row lg:items-center"
      >
        <div class="flex items-center gap-3">
          <RouterLink to="/admin" class="flex items-center gap-2">
            <span
              class="grid size-9 place-items-center rounded-full border border-ink/20 bg-paper text-ink"
            >
              <AppIcon name="settings" :size="19" />
            </span>
            <span class="text-lg font-extrabold tracking-tight text-ink">
              Админка
            </span>
          </RouterLink>

          <span
            class="hidden rounded-full bg-lilac/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink/70 sm:inline"
          >
            Hyrax
          </span>

          <div class="ml-auto flex items-center gap-2 lg:ml-4">
            <span
              class="hidden max-w-28 truncate text-xs font-semibold text-muted sm:block"
            >
              {{ nickname }}
            </span>
            <ThemeToggle />
            <RouterLink
              to="/"
              class="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-paper/80 px-3 py-1.5 text-xs font-semibold text-ink/75 transition hover:bg-paper hover:text-ink"
            >
              <AppIcon name="arrow-left" :size="14" />
              <span class="hidden sm:inline">В игру</span>
            </RouterLink>
          </div>
        </div>

        <nav
          class="flex items-center gap-1 overflow-x-auto pb-0.5 lg:ml-auto lg:pb-0"
        >
          <RouterLink
            v-for="tab in tabs"
            :key="tab.to"
            :to="tab.to"
            class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-muted transition hover:bg-paper hover:text-ink"
            exact-active-class="bg-paper text-ink shadow-[0_2px_0_rgba(88,70,45,0.08)]"
          >
            <AppIcon :name="tab.icon" :size="15" />
            {{ tab.label }}
          </RouterLink>
        </nav>
      </div>
    </header>

    <main class="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6">
      <RouterView />
    </main>
  </div>
</template>
