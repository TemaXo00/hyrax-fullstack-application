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
  { to: '/admin/payments', label: 'Платежи', icon: 'coin' as const },
  { to: '/admin/daily-rewards', label: 'Награды', icon: 'star' as const },
  { to: '/admin/pets', label: 'Питомцы', icon: 'paw' as const },
  { to: '/admin/users', label: 'Пользователи', icon: 'user' as const },
  { to: '/admin/feedback', label: 'Обращения', icon: 'message' as const },
  { to: '/admin/logs', label: 'Журнал', icon: 'clock' as const },
];
</script>

<template>
  <div class="min-h-screen lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
    <aside
      class="border-b border-ink/10 bg-paper/80 backdrop-blur-md lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r"
    >
      <div class="flex h-full flex-col gap-4 p-4">
        <div class="flex items-center gap-2">
          <RouterLink to="/admin" class="flex items-center gap-2">
            <span
              class="grid size-9 place-items-center rounded-full border border-ink/20 bg-cream text-ink"
            >
              <AppIcon name="settings" :size="19" />
            </span>
            <span class="text-lg font-extrabold tracking-tight text-ink">
              Админка
            </span>
          </RouterLink>
          <span
            class="rounded-full bg-lilac/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-ink/70"
          >
            Hyrax
          </span>
        </div>

        <nav
          class="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          <RouterLink
            v-for="tab in tabs"
            :key="tab.to"
            :to="tab.to"
            class="inline-flex shrink-0 items-center gap-2 rounded-2xl px-3 py-2 text-xs font-semibold text-muted transition hover:bg-cream hover:text-ink lg:w-full"
            exact-active-class="bg-cream text-ink shadow-[0_2px_0_rgba(88,70,45,0.08)]"
          >
            <AppIcon :name="tab.icon" :size="16" />
            {{ tab.label }}
          </RouterLink>
        </nav>

        <div
          class="mt-auto hidden flex-col gap-2 border-t border-ink/10 pt-3 lg:flex"
        >
          <span class="truncate text-xs font-semibold text-muted">
            {{ nickname }}
          </span>
          <div class="flex items-center gap-2">
            <ThemeToggle />
            <RouterLink
              to="/"
              class="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-ink/15 bg-cream/80 px-3 py-1.5 text-xs font-semibold text-ink/75 transition hover:bg-cream hover:text-ink"
            >
              <AppIcon name="arrow-left" :size="14" />
              В игру
            </RouterLink>
          </div>
        </div>
      </div>
    </aside>

    <div class="min-w-0">
      <div
        class="flex items-center justify-between gap-3 border-b border-ink/10 px-4 py-3 lg:hidden"
      >
        <span class="truncate text-xs font-semibold text-muted">
          {{ nickname }}
        </span>
        <div class="flex items-center gap-2">
          <ThemeToggle />
          <RouterLink
            to="/"
            class="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-paper/80 px-3 py-1.5 text-xs font-semibold text-ink/75 transition hover:bg-paper hover:text-ink"
          >
            <AppIcon name="arrow-left" :size="14" />
            В игру
          </RouterLink>
        </div>
      </div>

      <main class="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6">
        <RouterView />
      </main>
    </div>
  </div>
</template>
