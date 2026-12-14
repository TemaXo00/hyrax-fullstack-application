<script setup lang="ts">
import { useAdminFeedbackStore } from '@org/api-client';
import { formatDateTime } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  EmptyState,
  ModalDialog,
  PageTitle,
  Pager,
  SegmentedControl,
} from '@org/client-ui';
import {
  FEEDBACK_CATEGORIES,
  FEEDBACK_CATEGORY_LABELS,
  FEEDBACK_STATUSES,
  FEEDBACK_STATUS_LABELS,
} from '@org/types';
import { storeToRefs } from 'pinia';
import { computed, onMounted, reactive, ref } from 'vue';
import { z } from 'zod';

import { useZodForm } from '../validation/useZodForm';

import type { FeedbackView } from '@org/api-client';
import type { FeedbackCategory, FeedbackStatus } from '@org/types';

type StatusFilter = FeedbackStatus | 'ALL';

const store = useAdminFeedbackStore();
const { items, pagination, page, loading, saving } = storeToRefs(store);

const searchInput = ref('');
const categoryFilter = ref<FeedbackCategory | 'ALL'>('ALL');
const statusFilter = ref<StatusFilter>('ALL');

const target = ref<FeedbackView | null>(null);
const deleteTarget = ref<FeedbackView | null>(null);

const form = reactive<{
  status: FeedbackStatus;
  adminComment: string;
}>({
  status: 'NEW',
  adminComment: '',
});

const schema = z.object({
  status: z.enum(FEEDBACK_STATUSES),
  adminComment: z
    .string()
    .trim()
    .max(1000, 'Комментарий не должен быть длиннее 1000 символов.'),
});

const { visibleErrors, touch, validate, reset } = useZodForm(form, schema);

const statusOptions: Array<{ value: StatusFilter; label: string }> = [
  { value: 'ALL', label: 'Все' },
  ...FEEDBACK_STATUSES.map((value) => ({
    value,
    label: FEEDBACK_STATUS_LABELS[value],
  })),
];

const categoryOptions: Array<{
  value: FeedbackCategory | 'ALL';
  label: string;
}> = [
  { value: 'ALL', label: 'Все темы' },
  ...FEEDBACK_CATEGORIES.map((value) => ({
    value,
    label: FEEDBACK_CATEGORY_LABELS[value],
  })),
];

const statusSelectOptions = FEEDBACK_STATUSES.map((value) => ({
  value,
  label: FEEDBACK_STATUS_LABELS[value],
}));

const statusTone = computed<Record<FeedbackStatus, string>>(() => ({
  NEW: 'bg-butter/60 text-ink/80',
  IN_PROGRESS: 'bg-lilac/60 text-ink/80',
  RESOLVED: 'bg-moss/20 text-moss-dark',
  REJECTED: 'bg-clay/25 text-danger-ink',
}));

function applySearch(): void {
  store.setSearch(searchInput.value);
}

function applyCategory(event: Event): void {
  categoryFilter.value = (event.target as HTMLSelectElement).value as
    FeedbackCategory | 'ALL';
  store.setCategory(
    categoryFilter.value === 'ALL' ? null : categoryFilter.value,
  );
}

function applyStatus(value: StatusFilter): void {
  statusFilter.value = value;
  store.setStatus(value === 'ALL' ? null : value);
}

function openEdit(feedback: FeedbackView): void {
  target.value = feedback;
  form.status = feedback.status;
  form.adminComment = feedback.adminComment ?? '';
  reset();
}

function changeStatus(event: Event): void {
  form.status = (event.target as HTMLSelectElement).value as FeedbackStatus;
}

async function submit(): Promise<void> {
  const current = target.value;

  if (!current || !validate()) {
    return;
  }

  const success = await store.update(current.id, {
    status: form.status,
    adminComment: form.adminComment.trim() || null,
  });

  if (success) {
    target.value = null;
  }
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) {
    return;
  }

  const success = await store.remove(deleteTarget.value.id);

  if (success) {
    deleteTarget.value = null;
  }
}

onMounted(() => {
  void store.load();
});
</script>

<template>
  <div>
    <PageTitle
      title="Обратная связь"
      subtitle="Обращения игроков: ошибки, идеи и вопросы."
    >
      <template #aside>
        <AppButton
          variant="soft"
          size="sm"
          :loading="loading"
          @click="store.load"
        >
          Обновить
        </AppButton>
      </template>
    </PageTitle>

    <div class="mb-4 flex flex-wrap items-center gap-2.5">
      <div class="flex min-w-56 flex-1 items-center gap-2">
        <input
          v-model="searchInput"
          type="search"
          placeholder="Поиск по тексту или никнейму"
          class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
          @keyup.enter="applySearch"
        />
        <AppButton variant="soft" size="sm" @click="applySearch">
          Найти
        </AppButton>
      </div>

      <select
        :value="categoryFilter"
        class="rounded-2xl border border-ink/20 bg-paper px-3 py-2 text-sm text-ink outline-none transition focus:border-moss"
        @change="applyCategory"
      >
        <option
          v-for="option in categoryOptions"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>

      <SegmentedControl
        :model-value="statusFilter"
        :options="statusOptions"
        size="sm"
        @update:model-value="applyStatus"
      />
    </div>

    <div v-if="loading && items.length === 0" class="grid gap-3 lg:grid-cols-2">
      <div
        v-for="index in 4"
        :key="index"
        class="h-40 animate-pulse rounded-[28px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="items.length === 0"
      icon="message"
      title="Обращений пока нет"
      description="Когда игроки напишут через форму обратной связи, они появятся здесь."
    />

    <div v-else class="grid gap-3 lg:grid-cols-2">
      <AppCard
        v-for="feedback in items"
        :key="feedback.id"
        class="flex flex-col gap-3"
      >
        <div class="flex items-start gap-3">
          <span
            class="grid size-10 shrink-0 place-items-center rounded-full bg-lilac/60 text-ink/80"
          >
            <AppIcon name="message" :size="18" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-ink">
              {{ feedback.user?.nickname ?? 'Гость' }}
            </p>
            <p class="mt-0.5 text-[11px] text-muted">
              {{ feedback.categoryLabel }} ·
              {{ formatDateTime(feedback.createdAt) }}
            </p>
          </div>
          <span
            class="shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold"
            :class="statusTone[feedback.status]"
          >
            {{ feedback.statusLabel }}
          </span>
        </div>

        <p class="whitespace-pre-line text-xs leading-relaxed text-ink/80">
          {{ feedback.message }}
        </p>

        <p
          v-if="feedback.adminComment"
          class="rounded-2xl border border-ink/10 bg-cream/60 px-3 py-2 text-[11px] leading-relaxed text-muted"
        >
          <span class="font-semibold text-ink/70">Ответ: </span>
          {{ feedback.adminComment }}
        </p>

        <div
          class="mt-auto flex flex-wrap items-center justify-end gap-1.5 border-t border-ink/10 pt-3"
        >
          <AppButton variant="soft" size="sm" @click="openEdit(feedback)">
            Обработать
          </AppButton>
          <AppButton
            variant="danger"
            size="sm"
            @click="deleteTarget = feedback"
          >
            Удалить
          </AppButton>
        </div>
      </AppCard>
    </div>

    <Pager
      :page="page"
      :total-pages="pagination?.totalPages ?? 1"
      @change="store.setPage"
    />

    <ModalDialog
      :open="target !== null"
      title="Обработка обращения"
      description="Измените статус и при необходимости оставьте ответ."
      @close="target = null"
    >
      <form class="space-y-3" novalidate @submit.prevent="submit">
        <div
          v-if="target"
          class="rounded-2xl border border-ink/10 bg-cream/60 px-3 py-2.5 text-xs leading-relaxed text-ink/80"
        >
          <p class="font-semibold">{{ target.user?.nickname ?? 'Гость' }}</p>
          <p class="mt-1 whitespace-pre-line">{{ target.message }}</p>
        </div>

        <label class="block">
          <span class="field-label">Статус</span>
          <select
            :value="form.status"
            class="field-input mt-1.5"
            @change="changeStatus"
          >
            <option
              v-for="option in statusSelectOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>

        <label class="block">
          <span class="field-label">Комментарий</span>
          <textarea
            v-model="form.adminComment"
            rows="4"
            maxlength="1000"
            class="field-input mt-1.5 resize-none"
            placeholder="Необязательно"
            @input="touch('adminComment')"
            @blur="touch('adminComment')"
          />
          <span
            v-if="visibleErrors.adminComment"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.adminComment }}
          </span>
        </label>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="saving" block>
            Сохранить
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="saving"
            block
            @click="target = null"
          >
            Отмена
          </AppButton>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog
      :open="deleteTarget !== null"
      title="Удалить обращение?"
      description="Действие нельзя отменить."
      @close="deleteTarget = null"
    >
      <div class="flex gap-2">
        <AppButton
          variant="danger"
          :loading="saving"
          block
          @click="confirmDelete"
        >
          Удалить
        </AppButton>
        <AppButton
          variant="soft"
          :disabled="saving"
          block
          @click="deleteTarget = null"
        >
          Отмена
        </AppButton>
      </div>
    </ModalDialog>
  </div>
</template>
