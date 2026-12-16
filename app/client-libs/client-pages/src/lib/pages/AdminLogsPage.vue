<script setup lang="ts">
import { useAdminUsersStore } from '@org/api-client';
import { formatDateTime } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  EmptyState,
  PageTitle,
} from '@org/client-ui';
import { getAdminLogActionLabel } from '@org/types';
import { storeToRefs } from 'pinia';
import { onMounted } from 'vue';

import type { AdminLog } from '@org/api-client';

const store = useAdminUsersStore();
const { logs, logsLoading } = storeToRefs(store);

const DETAIL_LABELS: Record<string, string> = {
  feedbackId: 'Обращение',
  status: 'Статус',
  hasComment: 'С комментарием',
  assignedAdminId: 'Администратор',
  offerId: 'Предложение',
  dayNumber: 'День',
};

function formatDetails(details: unknown): string[] {
  if (!details || typeof details !== 'object') {
    return [];
  }

  return Object.entries(details as Record<string, unknown>)
    .filter(([, value]) => value !== null && value !== undefined)
    .map(([key, value]) => {
      const label = DETAIL_LABELS[key] ?? key;
      const printable =
        typeof value === 'boolean' ? (value ? 'да' : 'нет') : String(value);

      return `${label}: ${printable}`;
    });
}

function hasDetails(log: AdminLog): boolean {
  return formatDetails(log.details).length > 0;
}

onMounted(() => {
  void store.loadLogs();
});
</script>

<template>
  <div>
    <PageTitle
      title="Журнал действий"
      subtitle="Кто из администраторов что сделал и когда."
    >
      <template #aside>
        <AppButton
          variant="soft"
          size="sm"
          :loading="logsLoading"
          @click="store.loadLogs"
        >
          Обновить
        </AppButton>
      </template>
    </PageTitle>

    <div v-if="logsLoading && logs.length === 0" class="space-y-2">
      <div
        v-for="index in 6"
        :key="index"
        class="h-16 animate-pulse rounded-2xl border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="logs.length === 0"
      icon="settings"
      title="Журнал пуст"
      description="Здесь появятся блокировки, смены ролей, обращения и покупки."
    />

    <div v-else class="space-y-2">
      <AppCard v-for="log in logs" :key="log.id" class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <span
            class="inline-flex items-center gap-1.5 rounded-full bg-lilac/50 px-2.5 py-1 text-[10px] font-bold text-ink/75"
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
          </p>
          <span class="text-[11px] text-muted">
            {{ formatDateTime(log.createdAt) }}
          </span>
        </div>

        <ul
          v-if="hasDetails(log)"
          class="flex flex-wrap gap-1.5 text-[10px] font-semibold text-muted"
        >
          <li
            v-for="entry in formatDetails(log.details)"
            :key="entry"
            class="rounded-full bg-cream px-2 py-0.5"
          >
            {{ entry }}
          </li>
        </ul>
      </AppCard>
    </div>
  </div>
</template>
