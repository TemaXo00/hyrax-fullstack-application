<script setup lang="ts">
import { useAdminAchievementsStore } from '@org/api-client';
import { formatDateTime, formatNumber } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  CoinPill,
  EmptyState,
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
  imageUrl: string;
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
const formError = ref<string | null>(null);
const deleteTarget = ref<AdminAchievement | null>(null);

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
    imageUrl: '',
    conditionType: 'TOTAL_CLICKS',
    conditionValue: 1,
    rewardCoins: 0,
  };
}

const form = reactive<AchievementForm>(emptyForm());

const modalTitle = computed(() =>
  editingId.value ? 'Редактирование достижения' : 'Новое достижение',
);

function openCreate(): void {
  editingId.value = null;
  Object.assign(form, emptyForm());
  formError.value = null;
  formOpen.value = true;
}

function openEdit(achievement: AdminAchievement): void {
  editingId.value = achievement.id;
  form.code = achievement.code;
  form.title = achievement.title;
  form.description = achievement.description ?? '';
  form.imageUrl = achievement.imageUrl ?? '';
  form.conditionType = achievement.conditionType;
  form.conditionValue = achievement.conditionValue;
  form.rewardCoins = achievement.rewardCoins;
  formError.value = null;
  formOpen.value = true;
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

function validateForm(): string | null {
  if (form.code.trim().length < 3) {
    return 'Код должен быть не короче 3 символов.';
  }

  if (!form.title.trim()) {
    return 'Укажите название достижения.';
  }

  if (!Number.isFinite(form.conditionValue) || form.conditionValue < 1) {
    return 'Порог условия должен быть не меньше 1.';
  }

  if (!Number.isFinite(form.rewardCoins) || form.rewardCoins < 0) {
    return 'Награда не может быть отрицательной.';
  }

  return null;
}

async function submit(): Promise<void> {
  formError.value = validateForm();

  if (formError.value) {
    return;
  }

  const payload: CreateAchievementAdminInput = {
    code: form.code.trim(),
    title: form.title.trim(),
    description: form.description.trim() || null,
    imageUrl: form.imageUrl.trim() || null,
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
          <span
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
            <AppButton
              variant="soft"
              size="sm"
              @click="openEdit(achievement)"
            >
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
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
          />
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Название
          </span>
          <input
            v-model="form.title"
            type="text"
            placeholder="Первый клик"
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
          />
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Описание
          </span>
          <textarea
            v-model="form.description"
            rows="2"
            placeholder="Необязательно"
            class="w-full resize-none rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
          />
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Ссылка на изображение
          </span>
          <input
            v-model="form.imageUrl"
            type="url"
            placeholder="https://..."
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
          />
        </label>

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
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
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
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
          />
        </label>

        <p
          v-if="formError"
          class="rounded-2xl border border-clay/40 bg-[#f9e4df] px-3 py-2 text-xs font-medium text-[#7a3d31]"
        >
          {{ formError }}
        </p>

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
        Удаление недоступно, если достижение уже получено игроками. В этом случае
        сервер вернёт ошибку.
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
