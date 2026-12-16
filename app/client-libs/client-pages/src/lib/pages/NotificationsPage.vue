<script setup lang="ts">
import { useNotificationStore } from '@org/api-client';
import { formatDateTime } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  EmptyState,
  PageTitle,
  Pager,
  SegmentedControl,
} from '@org/client-ui';
import { storeToRefs } from 'pinia';
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';

import type { NotificationView } from '@org/api-client';

const store = useNotificationStore();
const router = useRouter();
const { items, pagination, page, unreadCount, loading, saving } =
  storeToRefs(store);

type Filter = 'ALL' | 'UNREAD';

const filter = ref<Filter>('ALL');

const filterOptions: Array<{ value: Filter; label: string }> = [
  { value: 'ALL', label: 'Все' },
  { value: 'UNREAD', label: 'Непрочитанные' },
];

const totalPages = computed(() => pagination.value?.totalPages ?? 1);

function applyFilter(value: Filter): void {
  filter.value = value;
  store.setUnreadOnly(value === 'UNREAD');
}

function changePage(next: number): void {
  store.setPage(next);
}

async function openNotification(notification: NotificationView): Promise<void> {
  if (!notification.isRead) {
    await store.markRead(notification.id);
  }

  if (notification.link) {
    await router.push(notification.link);
  }
}

function iconFor(type: NotificationView['type']): 'bell' | 'message' | 'coin' {
  if (type === 'FEEDBACK') {
    return 'message';
  }

  if (type === 'PAYMENT' || type === 'REWARD') {
    return 'coin';
  }

  return 'bell';
}

onMounted(() => {
  void store.load();
});
</script>

<template>
  <div>
    <PageTitle
      title="Уведомления"
      subtitle="Ответы на обращения, покупки и награды."
    >
      <template #aside>
        <AppButton
          v-if="unreadCount > 0"
          variant="soft"
          size="sm"
          :loading="saving"
          @click="store.markAllRead"
        >
          Прочитать все
        </AppButton>
      </template>
    </PageTitle>

    <AppCard tone="cream" class="mb-4" :padded="false">
      <div class="flex flex-wrap items-center justify-between gap-3 p-3">
        <SegmentedControl
          :model-value="filter"
          :options="filterOptions"
          @update:model-value="applyFilter"
        />
        <p class="px-2 text-[11px] font-medium text-muted">
          Непрочитанных: {{ unreadCount }}
        </p>
      </div>
    </AppCard>

    <div v-if="loading && items.length === 0" class="space-y-2">
      <div
        v-for="index in 5"
        :key="index"
        class="h-20 animate-pulse rounded-[24px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="items.length === 0"
      icon="bell"
      title="Уведомлений нет"
      description="Здесь появятся новости о покупках, наградах и обращениях."
    />

    <div v-else class="space-y-2">
      <AppCard
        v-for="notification in items"
        :key="notification.id"
        class="flex items-start gap-3"
        :class="notification.isRead ? '' : 'border-lilac/70'"
      >
        <span
          class="grid size-10 shrink-0 place-items-center rounded-full bg-lilac/50 text-ink/80"
        >
          <AppIcon :name="iconFor(notification.type)" :size="17" />
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <p class="text-sm font-bold text-ink">
              {{ notification.title }}
            </p>
            <span
              class="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold text-muted"
            >
              {{ notification.typeLabel }}
            </span>
            <span
              v-if="!notification.isRead"
              class="rounded-full bg-clay/25 px-2 py-0.5 text-[10px] font-bold text-danger-ink"
            >
              Новое
            </span>
          </div>
          <p
            class="mt-1 whitespace-pre-line text-xs leading-relaxed text-ink/75"
          >
            {{ notification.message }}
          </p>
          <p class="mt-1 text-[10px] text-muted">
            {{ formatDateTime(notification.createdAt) }}
          </p>

          <div class="mt-2 flex flex-wrap gap-1.5">
            <AppButton
              v-if="!notification.isRead"
              variant="soft"
              size="sm"
              @click="store.markRead(notification.id)"
            >
              Прочитано
            </AppButton>
            <AppButton
              v-if="notification.link"
              size="sm"
              @click="openNotification(notification)"
            >
              Открыть
            </AppButton>
            <AppButton
              variant="danger"
              size="sm"
              @click="store.remove(notification.id)"
            >
              Удалить
            </AppButton>
          </div>
        </div>
      </AppCard>

      <Pager :page="page" :total-pages="totalPages" @change="changePage" />
    </div>
  </div>
</template>
