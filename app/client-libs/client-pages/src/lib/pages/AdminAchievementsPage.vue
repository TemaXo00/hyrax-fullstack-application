<script setup lang="ts">
import { getFileContentUrl, useAdminAchievementsStore } from '@org/api-client';
import { useImageUpload } from '@org/client-composables';
import { formatDateTime, formatNumber } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  CoinPill,
  EmptyState,
  ImagePicker,
  ModalDialog,
  PageTitle,
  Pager,
  SegmentedControl,
} from '@org/client-ui';
import {
  ACHIEVEMENT_CONDITIONS,
  ACHIEVEMENT_CONDITION_LABELS,
} from '@org/types';
import { storeToRefs } from 'pinia';
import { computed, onMounted, reactive, ref } from 'vue';
import { z } from 'zod';

import { useZodForm } from '../validation/useZodForm';

import type { AdminAchievement } from '@org/api-client';
import type {
  AchievementCondition,
  CreateAchievementAdminInput,
} from '@org/types';

type Filter = AchievementCondition | 'ALL';

interface AchievementForm {
  code: string;
  title: string;
  description: string;
  imageId: string | null;
  conditionType: AchievementCondition;
  conditionValue: number;
  rewardCoins: number;
}

const store = useAdminAchievementsStore();
const { items, pagination, page, loading, saving } = storeToRefs(store);

const filter = ref<Filter>('ALL');
const searchInput = ref('');

const formOpen = ref(false);
const editingId = ref<string | null>(null);
const deleteTarget = ref<AdminAchievement | null>(null);

const {
  uploading: imageUploading,
  error: imageError,
  upload: uploadImage,
  reset: resetImageUpload,
} = useImageUpload();

const filterOptions: Array<{ value: Filter; label: string }> = [
  { value: 'ALL', label: 'Все' },
  ...ACHIEVEMENT_CONDITIONS.map((condition) => ({
    value: condition,
    label: ACHIEVEMENT_CONDITION_LABELS[condition],
  })),
];

const conditionOptions = ACHIEVEMENT_CONDITIONS.map((condition) => ({
  value: condition,
  label: ACHIEVEMENT_CONDITION_LABELS[condition],
}));

function emptyForm(): AchievementForm {
  return {
    code: '',
    title: '',
    description: '',
    imageId: null,
    conditionType: 'TOTAL_CLICKS',
    conditionValue: 1,
    rewardCoins: 0,
  };
}

const form = reactive<AchievementForm>(emptyForm());

const schema = z.object({
  code: z
    .string()
    .trim()
    .min(3, 'Код должен быть не короче 3 символов.')
    .max(70, 'Код должен быть не длиннее 70 символов.'),
  title: z
    .string()
    .trim()
    .min(1, 'Укажите название достижения.')
    .max(70, 'Название должно быть не длиннее 70 символов.'),
  description: z
    .string()
    .trim()
    .max(2000, 'Описание не должно быть длиннее 2000 символов.'),
  conditionValue: z.coerce
    .number()
    .int('Введите целое число.')
    .min(1, 'Порог условия должен быть не меньше 1.')
    .max(1_000_000_000, 'Порог условия слишком большой.'),
  rewardCoins: z.coerce
    .number()
    .int('Введите целое число.')
    .min(0, 'Награда не может быть отрицательной.')
    .max(2_000_000_000, 'Награда слишком большая.'),
});

const { visibleErrors, touch, validate, reset } = useZodForm(form, schema);

const modalTitle = computed(() =>
  editingId.value ? 'Редактирование достижения' : 'Новое достижение',
);

function openCreate(): void {
  editingId.value = null;
  Object.assign(form, emptyForm());
  reset();
  resetImageUpload();
  formOpen.value = true;
}

function openEdit(achievement: AdminAchievement): void {
  editingId.value = achievement.id;
  form.code = achievement.code;
  form.title = achievement.title;
  form.description = achievement.description ?? '';
  form.imageId = achievement.imageId;
  form.conditionType = achievement.conditionType;
  form.conditionValue = achievement.conditionValue;
  form.rewardCoins = achievement.rewardCoins;
  reset();
  resetImageUpload();
  formOpen.value = true;
}

async function onImageSelect(file: File): Promise<void> {
  const fileId = await uploadImage(file);

  if (fileId) {
    form.imageId = fileId;
  }
}

function applyFilter(value: Filter): void {
  filter.value = value;
  store.setCondition(value === 'ALL' ? null : value);
}

function applySearch(): void {
  store.setSearch(searchInput.value);
}

function changeCondition(event: Event): void {
  const value = (event.target as HTMLSelectElement).value;
  form.conditionType = value as AchievementCondition;
}

async function submit(): Promise<void> {
  if (!validate()) {
    return;
  }

  const payload: CreateAchievementAdminInput = {
    code: form.code.trim(),
    title: form.title.trim(),
    description: form.description.trim() || null,
    imageId: form.imageId,
    conditionType: form.conditionType,
    conditionValue: form.conditionValue,
    rewardCoins: form.rewardCoins,
  };

  const success = editingId.value
    ? await store.update(editingId.value, payload)
    : await store.create(payload);

  if (success) {
    formOpen.value = false;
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
      title="Достижения"
      subtitle="Каталог достижений: условия, награды и управление."
    >
      <template #aside>
        <AppButton size="sm" @click="openCreate">
          <AppIcon name="plus" :size="15" />
          Создать
        </AppButton>
      </template>
    </PageTitle>

    <div class="mb-4 flex flex-wrap items-center gap-2.5">
      <div class="flex min-w-56 flex-1 items-center gap-2">
        <input
          v-model="searchInput"
          type="search"
          placeholder="Поиск по названию или коду"
          class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
          @keyup.enter="applySearch"
        />
        <AppButton variant="soft" size="sm" @click="applySearch">
          Найти
        </AppButton>
      </div>

      <SegmentedControl
        :model-value="filter"
        :options="filterOptions"
        size="sm"
        @update:model-value="applyFilter"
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
      icon="trophy"
      title="Достижений пока нет"
      description="Создайте первое достижение, чтобы игроки могли получать награды."
    />

    <div v-else class="grid gap-3 lg:grid-cols-2">
      <AppCard
        v-for="achievement in items"
        :key="achievement.id"
        class="flex flex-col gap-3"
      >
        <div class="flex items-start gap-3">
          <img
            v-if="achievement.imageId"
            :src="getFileContentUrl(achievement.imageId)"
            :alt="achievement.title"
            class="size-10 shrink-0 rounded-full border border-ink/10 bg-paper object-cover"
          />
          <span
            v-else
            class="grid size-10 shrink-0 place-items-center rounded-full bg-butter/60 text-ink/80"
          >
            <AppIcon name="trophy" :size="18" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-ink">
              {{ achievement.title }}
            </p>
            <p class="mt-0.5 truncate font-mono text-[11px] text-muted">
              {{ achievement.code }}
            </p>
          </div>
          <CoinPill :value="achievement.rewardCoins" size="sm" />
        </div>

        <p
          v-if="achievement.description"
          class="line-clamp-3 text-xs leading-relaxed text-muted"
        >
          {{ achievement.description }}
        </p>

        <div class="flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            {{ achievement.conditionTypeLabel }}
          </span>
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            Порог: {{ formatNumber(achievement.conditionValue) }}
          </span>
        </div>

        <div
          class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3"
        >
          <span class="text-[10px] text-muted">
            Создано: {{ formatDateTime(achievement.createdAt) }}
          </span>
          <div class="flex gap-1.5">
            <AppButton variant="soft" size="sm" @click="openEdit(achievement)">
              Изменить
            </AppButton>
            <AppButton
              variant="danger"
              size="sm"
              @click="deleteTarget = achievement"
            >
              Удалить
            </AppButton>
          </div>
        </div>
      </AppCard>
    </div>

    <Pager
      :page="page"
      :total-pages="pagination?.totalPages ?? 1"
      @change="store.setPage"
    />

    <ModalDialog
      :open="formOpen"
      :title="modalTitle"
      description="Заполните условие и награду. Код должен быть уникальным."
      @close="formOpen = false"
    >
      <form class="space-y-3" @submit.prevent="submit">
        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Код
          </span>
          <input
            v-model="form.code"
            type="text"
            placeholder="FIRST_CLICK"
            class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
            :class="
              visibleErrors.code
                ? 'border-clay focus:border-clay'
                : 'border-ink/20'
            "
            @input="touch('code')"
            @blur="touch('code')"
          />
          <span
            v-if="visibleErrors.code"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.code }}
          </span>
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Название
          </span>
          <input
            v-model="form.title"
            type="text"
            placeholder="Первый клик"
            class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
            :class="
              visibleErrors.title
                ? 'border-clay focus:border-clay'
                : 'border-ink/20'
            "
            @input="touch('title')"
            @blur="touch('title')"
          />
          <span
            v-if="visibleErrors.title"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.title }}
          </span>
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Описание
          </span>
          <textarea
            v-model="form.description"
            rows="2"
            placeholder="Необязательно"
            class="w-full resize-none rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
            :class="
              visibleErrors.description
                ? 'border-clay focus:border-clay'
                : 'border-ink/20'
            "
            @input="touch('description')"
            @blur="touch('description')"
          />
          <span
            v-if="visibleErrors.description"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.description }}
          </span>
        </label>

        <ImagePicker
          :model-value="form.imageId"
          :uploading="imageUploading"
          :error="imageError"
          @update:model-value="form.imageId = $event"
          @select="onImageSelect"
          @remove="form.imageId = null"
        />

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Условие
            </span>
            <select
              :value="form.conditionType"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              @change="changeCondition"
            >
              <option
                v-for="option in conditionOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Порог
            </span>
            <input
              v-model.number="form.conditionValue"
              type="number"
              min="1"
              class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              :class="
                visibleErrors.conditionValue
                  ? 'border-clay focus:border-clay'
                  : 'border-ink/20'
              "
              @input="touch('conditionValue')"
              @blur="touch('conditionValue')"
            />
            <span
              v-if="visibleErrors.conditionValue"
              class="mt-1 block text-[11px] font-medium text-danger-ink"
            >
              {{ visibleErrors.conditionValue }}
            </span>
          </label>
        </div>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Награда в монетах
          </span>
          <input
            v-model.number="form.rewardCoins"
            type="number"
            min="0"
            class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            :class="
              visibleErrors.rewardCoins
                ? 'border-clay focus:border-clay'
                : 'border-ink/20'
            "
            @input="touch('rewardCoins')"
            @blur="touch('rewardCoins')"
          />
          <span
            v-if="visibleErrors.rewardCoins"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.rewardCoins }}
          </span>
        </label>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="saving" block>
            {{ editingId ? 'Сохранить' : 'Создать' }}
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="saving"
            block
            @click="formOpen = false"
          >
            Отмена
          </AppButton>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog
      :open="deleteTarget !== null"
      title="Удалить достижение?"
      :description="
        deleteTarget
          ? `«${deleteTarget.title}» будет удалено без возможности восстановления.`
          : ''
      "
      @close="deleteTarget = null"
    >
      <p class="text-xs leading-relaxed text-muted">
        Удаление недоступно, если достижение уже получено игроками. В этом
        случае сервер вернёт ошибку.
      </p>
      <div class="mt-4 flex gap-2">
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
