<script setup lang="ts">
import {
  getFileContentUrl,
  useAdminCosmeticStore,
  useAdminFoodStore,
  useAdminUpgradeStore,
} from '@org/api-client';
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
  COSMETIC_RARITIES,
  COSMETIC_RARITY_LABELS,
  COSMETIC_SLOTS,
  COSMETIC_SLOT_LABELS,
  UPGRADE_EFFECT_TYPES,
  UPGRADE_EFFECT_LABELS,
} from '@org/types';
import { storeToRefs } from 'pinia';
import { computed, onMounted, reactive, ref } from 'vue';
import { z } from 'zod';

import { useZodForm } from '../validation/useZodForm';

import type { AdminCosmetic, AdminFood, AdminUpgrade } from '@org/api-client';
import type {
  CosmeticRarity,
  CosmeticSlot,
  CreateCosmeticAdminInput,
  CreateFoodAdminInput,
  CreateUpgradeAdminInput,
  UpdateCosmeticAdminInput,
  UpdateFoodAdminInput,
  UpdateUpgradeAdminInput,
  UpgradeEffectType,
} from '@org/types';

type CatalogTab = 'FOOD' | 'COSMETIC' | 'UPGRADE';

interface ShopForm {
  name: string;
  description: string;
  imageId: string | null;
  price: number;
  isActive: boolean;
  hungerRestore: number;
  moodBonus: number;
  slot: CosmeticSlot;
  rarity: CosmeticRarity;
  effectType: UpgradeEffectType;
  effectValue: number;
  basePrice: number;
  priceMultiplier: number;
  maxLevel: number;
}

interface ShopRow {
  id: string;
  name: string;
  description: string | null;
  imageId: string | null;
  price: number;
  isActive: boolean;
  createdAt: string;
  details: string[];
  source: AdminFood | AdminCosmetic | AdminUpgrade;
}

type ShopPayload =
  CreateFoodAdminInput | CreateCosmeticAdminInput | CreateUpgradeAdminInput;

const foodStore = useAdminFoodStore();
const cosmeticStore = useAdminCosmeticStore();
const upgradeStore = useAdminUpgradeStore();

const {
  items: foods,
  pagination: foodPagination,
  page: foodPage,
  loading: foodLoading,
  saving: foodSaving,
} = storeToRefs(foodStore);
const {
  items: cosmetics,
  pagination: cosmeticPagination,
  page: cosmeticPage,
  loading: cosmeticLoading,
  saving: cosmeticSaving,
} = storeToRefs(cosmeticStore);
const {
  items: upgrades,
  pagination: upgradePagination,
  page: upgradePage,
  loading: upgradeLoading,
  saving: upgradeSaving,
} = storeToRefs(upgradeStore);

const tab = ref<CatalogTab>('FOOD');
const searchInput = ref('');

const formOpen = ref(false);
const editingId = ref<string | null>(null);
const deleteTarget = ref<ShopRow | null>(null);

const {
  uploading: imageUploading,
  error: imageError,
  upload: uploadImage,
  reset: resetImageUpload,
} = useImageUpload();

const tabOptions: Array<{ value: CatalogTab; label: string }> = [
  { value: 'FOOD', label: 'Еда' },
  { value: 'COSMETIC', label: 'Косметика' },
  { value: 'UPGRADE', label: 'Улучшения' },
];

const slotOptions = COSMETIC_SLOTS.map((slot) => ({
  value: slot,
  label: COSMETIC_SLOT_LABELS[slot],
}));

const rarityOptions = COSMETIC_RARITIES.map((rarity) => ({
  value: rarity,
  label: COSMETIC_RARITY_LABELS[rarity],
}));

const effectOptions = UPGRADE_EFFECT_TYPES.map((effect) => ({
  value: effect,
  label: UPGRADE_EFFECT_LABELS[effect],
}));

const rows = computed<ShopRow[]>(() => {
  if (tab.value === 'COSMETIC') {
    return cosmetics.value.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      imageId: item.imageId,
      price: item.price,
      isActive: item.isActive,
      createdAt: item.createdAt,
      details: [item.slotLabel, item.rarityLabel],
      source: item,
    }));
  }

  if (tab.value === 'UPGRADE') {
    return upgrades.value.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      imageId: item.imageId,
      price: item.basePrice,
      isActive: true,
      createdAt: item.createdAt,
      details: [
        item.effectTypeLabel,
        `Эффект: ${formatNumber(item.effectValue)}`,
        `Макс. уровень: ${formatNumber(item.maxLevel)}`,
      ],
      source: item,
    }));
  }

  return foods.value.map((item) => ({
    id: item.id,
    name: item.name,
    description: item.description,
    imageId: item.imageId,
    price: item.price,
    isActive: item.isActive,
    createdAt: item.createdAt,
    details: [
      `Голод: +${formatNumber(item.hungerRestore)}`,
      `Настроение: +${formatNumber(item.moodBonus)}`,
    ],
    source: item,
  }));
});

const activePagination = computed(() => {
  if (tab.value === 'COSMETIC') {
    return cosmeticPagination.value;
  }

  if (tab.value === 'UPGRADE') {
    return upgradePagination.value;
  }

  return foodPagination.value;
});

const activePage = computed(() => {
  if (tab.value === 'COSMETIC') {
    return cosmeticPage.value;
  }

  if (tab.value === 'UPGRADE') {
    return upgradePage.value;
  }

  return foodPage.value;
});

const activeLoading = computed(() => {
  if (tab.value === 'COSMETIC') {
    return cosmeticLoading.value;
  }

  if (tab.value === 'UPGRADE') {
    return upgradeLoading.value;
  }

  return foodLoading.value;
});

const activeSaving = computed(() => {
  if (tab.value === 'COSMETIC') {
    return cosmeticSaving.value;
  }

  if (tab.value === 'UPGRADE') {
    return upgradeSaving.value;
  }

  return foodSaving.value;
});

const formTitle = computed(() => {
  if (tab.value === 'COSMETIC') {
    return editingId.value ? 'Редактирование косметики' : 'Новая косметика';
  }

  if (tab.value === 'UPGRADE') {
    return editingId.value ? 'Редактирование улучшения' : 'Новое улучшение';
  }

  return editingId.value ? 'Редактирование еды' : 'Новая еда';
});

const emptyLabel = computed(() => {
  if (tab.value === 'COSMETIC') {
    return 'Косметики пока нет';
  }

  if (tab.value === 'UPGRADE') {
    return 'Улучшений пока нет';
  }

  return 'Еды пока нет';
});

function statusLabel(row: ShopRow): string {
  return row.isActive ? 'В продаже' : 'Скрыто из магазина';
}

function emptyForm(): ShopForm {
  return {
    name: '',
    description: '',
    imageId: null,
    price: 0,
    isActive: true,
    hungerRestore: 0,
    moodBonus: 0,
    slot: 'HAT',
    rarity: 'COMMON',
    effectType: 'CLICK_POWER',
    effectValue: 1,
    basePrice: 100,
    priceMultiplier: 1.5,
    maxLevel: 10,
  };
}

const form = reactive<ShopForm>(emptyForm());

const nonNegativeInt = (message: string) =>
  z.coerce.number().int('Введите целое число.').min(0, message);

const schema = computed(() => {
  const common = {
    name: z
      .string()
      .trim()
      .min(1, 'Укажите название позиции.')
      .max(70, 'Название должно быть не длиннее 70 символов.'),
    description: z
      .string()
      .trim()
      .max(2000, 'Описание не должно быть длиннее 2000 символов.'),
  };

  if (tab.value === 'UPGRADE') {
    return z.object({
      ...common,
      basePrice: nonNegativeInt('Базовая цена должна быть неотрицательной.'),
      effectValue: nonNegativeInt(
        'Значение эффекта должно быть неотрицательным.',
      ),
      priceMultiplier: z.coerce
        .number()
        .min(1, 'Множитель цены должен быть не меньше 1.')
        .max(100, 'Множитель цены слишком большой.'),
      maxLevel: z.coerce
        .number()
        .int('Введите целое число.')
        .min(1, 'Максимальный уровень должен быть не меньше 1.')
        .max(1000, 'Максимальный уровень должен быть не больше 1000.'),
    });
  }

  if (tab.value === 'FOOD') {
    return z.object({
      ...common,
      price: nonNegativeInt('Цена должна быть неотрицательной.'),
      hungerRestore: z.coerce
        .number()
        .int('Введите целое число.')
        .min(0, 'Восстановление голода должно быть от 0 до 100.')
        .max(100, 'Восстановление голода должно быть от 0 до 100.'),
      moodBonus: z.coerce
        .number()
        .int('Введите целое число.')
        .min(0, 'Бонус настроения должен быть от 0 до 100.')
        .max(100, 'Бонус настроения должен быть от 0 до 100.'),
    });
  }

  return z.object({
    ...common,
    price: nonNegativeInt('Цена должна быть неотрицательной.'),
  });
});

const { visibleErrors, touch, validate, reset } = useZodForm(form, schema);

function loadActive(): void {
  if (tab.value === 'COSMETIC') {
    void cosmeticStore.load();

    return;
  }

  if (tab.value === 'UPGRADE') {
    void upgradeStore.load();

    return;
  }

  void foodStore.load();
}

function selectTab(value: CatalogTab): void {
  tab.value = value;
  loadActive();
}

function applySearch(): void {
  if (tab.value === 'COSMETIC') {
    cosmeticStore.setSearch(searchInput.value);

    return;
  }

  if (tab.value === 'UPGRADE') {
    upgradeStore.setSearch(searchInput.value);

    return;
  }

  foodStore.setSearch(searchInput.value);
}

function changePage(next: number): void {
  if (tab.value === 'COSMETIC') {
    cosmeticStore.setPage(next);

    return;
  }

  if (tab.value === 'UPGRADE') {
    upgradeStore.setPage(next);

    return;
  }

  foodStore.setPage(next);
}

function openCreate(): void {
  editingId.value = null;
  Object.assign(form, emptyForm());
  reset();
  resetImageUpload();
  formOpen.value = true;
}

function openEdit(row: ShopRow): void {
  editingId.value = row.id;
  Object.assign(form, emptyForm());

  if (tab.value === 'COSMETIC') {
    const item = row.source as AdminCosmetic;

    form.name = item.name;
    form.description = item.description ?? '';
    form.imageId = item.imageId;
    form.price = item.price;
    form.isActive = item.isActive;
    form.slot = item.slot;
    form.rarity = item.rarity;
  } else if (tab.value === 'UPGRADE') {
    const item = row.source as AdminUpgrade;

    form.name = item.name;
    form.description = item.description ?? '';
    form.imageId = item.imageId;
    form.effectType = item.effectType;
    form.effectValue = item.effectValue;
    form.basePrice = item.basePrice;
    form.priceMultiplier = Number(item.priceMultiplier);
    form.maxLevel = item.maxLevel;
  } else {
    const item = row.source as AdminFood;

    form.name = item.name;
    form.description = item.description ?? '';
    form.imageId = item.imageId;
    form.price = item.price;
    form.isActive = item.isActive;
    form.hungerRestore = item.hungerRestore;
    form.moodBonus = item.moodBonus;
  }

  reset();
  resetImageUpload();
  formOpen.value = true;
}

function changeSlot(event: Event): void {
  form.slot = (event.target as HTMLSelectElement).value as CosmeticSlot;
}

function changeRarity(event: Event): void {
  form.rarity = (event.target as HTMLSelectElement).value as CosmeticRarity;
}

function changeEffect(event: Event): void {
  form.effectType = (event.target as HTMLSelectElement)
    .value as UpgradeEffectType;
}

function buildPayload(): ShopPayload {
  if (tab.value === 'COSMETIC') {
    return {
      name: form.name.trim(),
      description: form.description.trim() || null,
      imageId: form.imageId,
      price: form.price,
      isActive: form.isActive,
      slot: form.slot,
      rarity: form.rarity,
    };
  }

  if (tab.value === 'UPGRADE') {
    return {
      name: form.name.trim(),
      description: form.description.trim() || null,
      imageId: form.imageId,
      effectType: form.effectType,
      effectValue: form.effectValue,
      basePrice: form.basePrice,
      priceMultiplier: form.priceMultiplier,
      maxLevel: form.maxLevel,
    };
  }

  return {
    name: form.name.trim(),
    description: form.description.trim() || null,
    imageId: form.imageId,
    price: form.price,
    isActive: form.isActive,
    hungerRestore: form.hungerRestore,
    moodBonus: form.moodBonus,
  };
}

async function onImageSelect(file: File): Promise<void> {
  const fileId = await uploadImage(file);

  if (fileId) {
    form.imageId = fileId;
  }
}

async function persist(payload: ShopPayload): Promise<boolean> {
  if (tab.value === 'COSMETIC') {
    return editingId.value
      ? await cosmeticStore.update(
          editingId.value,
          payload as UpdateCosmeticAdminInput,
        )
      : await cosmeticStore.create(payload as CreateCosmeticAdminInput);
  }

  if (tab.value === 'UPGRADE') {
    return editingId.value
      ? await upgradeStore.update(
          editingId.value,
          payload as UpdateUpgradeAdminInput,
        )
      : await upgradeStore.create(payload as CreateUpgradeAdminInput);
  }

  return editingId.value
    ? await foodStore.update(editingId.value, payload as UpdateFoodAdminInput)
    : await foodStore.create(payload as CreateFoodAdminInput);
}

async function submit(): Promise<void> {
  if (!validate()) {
    return;
  }

  const success = await persist(buildPayload());

  if (success) {
    formOpen.value = false;
  }
}

async function confirmDelete(): Promise<void> {
  const target = deleteTarget.value;

  if (!target) {
    return;
  }

  let success = false;

  if (tab.value === 'COSMETIC') {
    success = await cosmeticStore.remove(target.id);
  } else if (tab.value === 'UPGRADE') {
    success = await upgradeStore.remove(target.id);
  } else {
    success = await foodStore.remove(target.id);
  }

  if (success) {
    deleteTarget.value = null;
  }
}

onMounted(loadActive);
</script>

<template>
  <div>
    <PageTitle title="Магазин" subtitle="Каталоги еды, косметики и улучшений.">
      <template #aside>
        <AppButton size="sm" @click="openCreate">
          <AppIcon name="plus" :size="15" />
          Создать
        </AppButton>
      </template>
    </PageTitle>

    <div class="mb-4 flex flex-wrap items-center gap-2.5">
      <SegmentedControl
        :model-value="tab"
        :options="tabOptions"
        size="sm"
        @update:model-value="selectTab"
      />

      <div class="flex min-w-56 flex-1 items-center gap-2">
        <input
          v-model="searchInput"
          type="search"
          placeholder="Поиск по названию"
          class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
          @keyup.enter="applySearch"
        />
        <AppButton variant="soft" size="sm" @click="applySearch">
          Найти
        </AppButton>
      </div>
    </div>

    <div
      v-if="activeLoading && rows.length === 0"
      class="grid gap-3 lg:grid-cols-2"
    >
      <div
        v-for="index in 4"
        :key="index"
        class="h-40 animate-pulse rounded-[28px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="rows.length === 0"
      icon="bag"
      :title="emptyLabel"
      description="Создайте первую позицию, чтобы она появилась в магазине."
    />

    <div v-else class="grid gap-3 lg:grid-cols-2">
      <AppCard v-for="row in rows" :key="row.id" class="flex flex-col gap-3">
        <div class="flex items-start gap-3">
          <img
            v-if="row.imageId"
            :src="getFileContentUrl(row.imageId)"
            :alt="row.name"
            class="size-10 shrink-0 rounded-full border border-ink/10 bg-paper object-cover"
          />
          <span
            v-else
            class="grid size-10 shrink-0 place-items-center rounded-full bg-butter/60 text-ink/80"
          >
            <AppIcon name="bag" :size="18" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-ink">
              {{ row.name }}
            </p>
            <p class="mt-0.5 text-[11px] text-muted">
              {{ statusLabel(row) }}
            </p>
          </div>
          <CoinPill :value="row.price" size="sm" />
        </div>

        <p
          v-if="row.description"
          class="line-clamp-3 text-xs leading-relaxed text-muted"
        >
          {{ row.description }}
        </p>

        <div class="flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span
            v-for="detail in row.details"
            :key="detail"
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            {{ detail }}
          </span>
        </div>

        <div
          class="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3"
        >
          <span class="text-[10px] text-muted">
            Создано: {{ formatDateTime(row.createdAt) }}
          </span>
          <div class="flex gap-1.5">
            <AppButton variant="soft" size="sm" @click="openEdit(row)">
              Изменить
            </AppButton>
            <AppButton variant="danger" size="sm" @click="deleteTarget = row">
              Удалить
            </AppButton>
          </div>
        </div>
      </AppCard>
    </div>

    <Pager
      :page="activePage"
      :total-pages="activePagination?.totalPages ?? 1"
      @change="changePage"
    />

    <ModalDialog
      :open="formOpen"
      :title="formTitle"
      description="Заполните параметры позиции каталога."
      @close="formOpen = false"
    >
      <form class="space-y-3" @submit.prevent="submit">
        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Название
          </span>
          <input
            v-model="form.name"
            type="text"
            placeholder="Название позиции"
            class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
            :class="
              visibleErrors.name
                ? 'border-clay focus:border-clay'
                : 'border-ink/20'
            "
            @input="touch('name')"
            @blur="touch('name')"
          />
          <span
            v-if="visibleErrors.name"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.name }}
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

        <label v-if="tab !== 'UPGRADE'" class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Цена
          </span>
          <input
            v-model.number="form.price"
            type="number"
            min="0"
            class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            :class="
              visibleErrors.price
                ? 'border-clay focus:border-clay'
                : 'border-ink/20'
            "
            @input="touch('price')"
            @blur="touch('price')"
          />
          <span
            v-if="visibleErrors.price"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.price }}
          </span>
        </label>

        <div v-if="tab === 'FOOD'" class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Восстановление голода
            </span>
            <input
              v-model.number="form.hungerRestore"
              type="number"
              min="0"
              max="100"
              class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              :class="
                visibleErrors.hungerRestore
                  ? 'border-clay focus:border-clay'
                  : 'border-ink/20'
              "
              @input="touch('hungerRestore')"
              @blur="touch('hungerRestore')"
            />
            <span
              v-if="visibleErrors.hungerRestore"
              class="mt-1 block text-[11px] font-medium text-danger-ink"
            >
              {{ visibleErrors.hungerRestore }}
            </span>
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Бонус настроения
            </span>
            <input
              v-model.number="form.moodBonus"
              type="number"
              min="0"
              max="100"
              class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              :class="
                visibleErrors.moodBonus
                  ? 'border-clay focus:border-clay'
                  : 'border-ink/20'
              "
              @input="touch('moodBonus')"
              @blur="touch('moodBonus')"
            />
            <span
              v-if="visibleErrors.moodBonus"
              class="mt-1 block text-[11px] font-medium text-danger-ink"
            >
              {{ visibleErrors.moodBonus }}
            </span>
          </label>
        </div>

        <div v-if="tab === 'COSMETIC'" class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Слот
            </span>
            <select
              :value="form.slot"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              @change="changeSlot"
            >
              <option
                v-for="option in slotOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Редкость
            </span>
            <select
              :value="form.rarity"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              @change="changeRarity"
            >
              <option
                v-for="option in rarityOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
        </div>

        <div v-if="tab === 'UPGRADE'" class="space-y-3">
          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Тип эффекта
            </span>
            <select
              :value="form.effectType"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
              @change="changeEffect"
            >
              <option
                v-for="option in effectOptions"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </option>
            </select>
          </label>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="block">
              <span class="mb-1 block text-xs font-semibold text-ink/80">
                Значение эффекта
              </span>
              <input
                v-model.number="form.effectValue"
                type="number"
                min="0"
                class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
                :class="
                  visibleErrors.effectValue
                    ? 'border-clay focus:border-clay'
                    : 'border-ink/20'
                "
                @input="touch('effectValue')"
                @blur="touch('effectValue')"
              />
              <span
                v-if="visibleErrors.effectValue"
                class="mt-1 block text-[11px] font-medium text-danger-ink"
              >
                {{ visibleErrors.effectValue }}
              </span>
            </label>

            <label class="block">
              <span class="mb-1 block text-xs font-semibold text-ink/80">
                Базовая цена
              </span>
              <input
                v-model.number="form.basePrice"
                type="number"
                min="0"
                class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
                :class="
                  visibleErrors.basePrice
                    ? 'border-clay focus:border-clay'
                    : 'border-ink/20'
                "
                @input="touch('basePrice')"
                @blur="touch('basePrice')"
              />
              <span
                v-if="visibleErrors.basePrice"
                class="mt-1 block text-[11px] font-medium text-danger-ink"
              >
                {{ visibleErrors.basePrice }}
              </span>
            </label>

            <label class="block">
              <span class="mb-1 block text-xs font-semibold text-ink/80">
                Множитель цены
              </span>
              <input
                v-model.number="form.priceMultiplier"
                type="number"
                min="1"
                step="0.1"
                class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
                :class="
                  visibleErrors.priceMultiplier
                    ? 'border-clay focus:border-clay'
                    : 'border-ink/20'
                "
                @input="touch('priceMultiplier')"
                @blur="touch('priceMultiplier')"
              />
              <span
                v-if="visibleErrors.priceMultiplier"
                class="mt-1 block text-[11px] font-medium text-danger-ink"
              >
                {{ visibleErrors.priceMultiplier }}
              </span>
            </label>

            <label class="block">
              <span class="mb-1 block text-xs font-semibold text-ink/80">
                Максимальный уровень
              </span>
              <input
                v-model.number="form.maxLevel"
                type="number"
                min="1"
                max="1000"
                class="w-full rounded-2xl border bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
                :class="
                  visibleErrors.maxLevel
                    ? 'border-clay focus:border-clay'
                    : 'border-ink/20'
                "
                @input="touch('maxLevel')"
                @blur="touch('maxLevel')"
              />
              <span
                v-if="visibleErrors.maxLevel"
                class="mt-1 block text-[11px] font-medium text-danger-ink"
              >
                {{ visibleErrors.maxLevel }}
              </span>
            </label>
          </div>
        </div>

        <label
          v-if="tab !== 'UPGRADE'"
          class="flex items-center gap-2 text-xs font-semibold text-ink/80"
        >
          <input v-model="form.isActive" type="checkbox" />
          Показывать в магазине
        </label>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="activeSaving" block>
            {{ editingId ? 'Сохранить' : 'Создать' }}
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="activeSaving"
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
      title="Удалить позицию?"
      :description="
        deleteTarget
          ? `«${deleteTarget.name}» будет удалена без возможности восстановления.`
          : ''
      "
      @close="deleteTarget = null"
    >
      <p class="text-xs leading-relaxed text-muted">
        Удаление недоступно, если позиция используется игроками или входит в
        ежедневную награду. В этом случае сервер вернёт ошибку.
      </p>
      <div class="mt-4 flex gap-2">
        <AppButton
          variant="danger"
          :loading="activeSaving"
          block
          @click="confirmDelete"
        >
          Удалить
        </AppButton>
        <AppButton
          variant="soft"
          :disabled="activeSaving"
          block
          @click="deleteTarget = null"
        >
          Отмена
        </AppButton>
      </div>
    </ModalDialog>
  </div>
</template>
