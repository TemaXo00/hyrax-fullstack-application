<script setup lang="ts">
import { useAdminStatsStore } from '@org/api-client';
import { formatDateTime, formatNumber } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  EmptyState,
  PageTitle,
} from '@org/client-ui';
import { getAdminLogActionLabel } from '@org/types';
import { storeToRefs } from 'pinia';
import { computed, onMounted } from 'vue';

const statsStore = useAdminStatsStore();
const { stats, loading } = storeToRefs(statsStore);

function formatDetails(details: unknown): string {
  if (!details || typeof details !== 'object') {
    return '';
  }

  return Object.entries(details as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([key, value]) => `${key}: ${String(value)}`)
    .join(' · ');
}

const cards = computed(() => [
  {
    label: 'Пользователи',
    value: stats.value?.users ?? 0,
    icon: 'user' as const,
    tone: 'paper' as const,
  },
  {
    label: 'Администраторы',
    value: stats.value?.admins ?? 0,
    icon: 'settings' as const,
    tone: 'lilac' as const,
  },
  {
    label: 'Заблокированы',
    value: stats.value?.blockedUsers ?? 0,
    icon: 'lock' as const,
    tone: 'cream' as const,
  },
  {
    label: 'Достижения',
    value: stats.value?.achievements ?? 0,
    icon: 'trophy' as const,
    tone: 'paper' as const,
  },
  {
    label: 'Питомцы',
    value: stats.value?.pets ?? 0,
    icon: 'paw' as const,
    tone: 'cream' as const,
  },
]);

function reload(): void {
  void statsStore.load();
}

onMounted(reload);
</script>

<template>
  <div>
    <PageTitle
      title="Статистика"
      subtitle="Сводка по пользователям, достижениям и питомцам."
    >
      <template #aside>
        <AppButton variant="soft" size="sm" :loading="loading" @click="reload">
          Обновить
        </AppButton>
      </template>
    </PageTitle>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
      <AppCard
        v-for="card in cards"
        :key="card.label"
        :tone="card.tone"
        class="flex items-center gap-3"
      >
        <span
          class="grid size-11 shrink-0 place-items-center rounded-full bg-paper text-ink/70"
        >
          <AppIcon :name="card.icon" :size="21" />
        </span>
        <div class="min-w-0">
          <p
            class="text-[11px] font-semibold uppercase tracking-wide text-muted"
          >
            {{ card.label }}
          </p>
          <p class="text-2xl font-extrabold tabular-nums text-ink">
            {{ formatNumber(card.value) }}
          </p>
        </div>
      </AppCard>
    </div>

    <AppCard class="mt-5">
      <div class="mb-4 flex items-center justify-between gap-3">
        <h2 class="text-sm font-bold text-ink">Последние действия админов</h2>
        <span class="text-[11px] font-medium text-muted">
          {{ stats?.recentLogs.length ?? 0 }} записей
        </span>
      </div>

      <div v-if="loading && !stats" class="space-y-2">
        <div
          v-for="index in 4"
          :key="index"
          class="h-12 animate-pulse rounded-2xl bg-cream/70"
        />
      </div>

      <EmptyState
        v-else-if="!stats?.recentLogs.length"
        icon="star"
        title="Журнал пуст"
        description="Здесь появятся блокировки, смены ролей и отзывы сессий."
      />

      <ul v-else class="divide-y divide-ink/10">
        <li
          v-for="log in stats.recentLogs"
          :key="log.id"
          class="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:gap-3"
        >
          <span
            class="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-lilac/50 px-2.5 py-1 text-[10px] font-bold text-ink/75"
          >
            <AppIcon name="settings" :size="12" />
            {{ getAdminLogActionLabel(log.action) }}
          </span>
          <p class="min-w-0 flex-1 text-xs text-ink/80">
            <span class="font-bold text-ink">{{ log.admin.nickname }}</span>
            <template v-if="log.targetUser">
              →
              <span class="font-semibold">{{ log.targetUser.nickname }}</span>
            </template>
            <span
              v-if="formatDetails(log.details)"
              class="block text-[10px] text-muted"
            >
              {{ formatDetails(log.details) }}
            </span>
          </p>
          <span class="shrink-0 text-[11px] text-muted">
            {{ formatDateTime(log.createdAt) }}
          </span>
        </li>
      </ul>
    </AppCard>
  </div>
</template>
