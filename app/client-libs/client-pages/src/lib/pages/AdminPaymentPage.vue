<script setup lang="ts">
import { getAdminCosmetics, useAdminPaymentStore } from '@org/api-client';
import { formatDateTime } from '@org/client-core';
import {
  AppButton,
  AppCard,
  EmptyState,
  ModalDialog,
  PageTitle,
} from '@org/client-ui';
import { PAYMENT_OFFER_TYPES, PAYMENT_OFFER_TYPE_LABELS } from '@org/types';
import { storeToRefs } from 'pinia';
import { computed, onMounted, reactive, ref } from 'vue';
import { z } from 'zod';

import { useZodForm } from '../validation/useZodForm';

import type { AdminCosmetic, PaymentOffer } from '@org/api-client';
import type { CreatePaymentOfferInput, PaymentOfferType } from '@org/types';

type PaymentOfferItem = PaymentOffer;

const store = useAdminPaymentStore();
const { items, loading, saving } = storeToRefs(store);

const cosmetics = ref<AdminCosmetic[]>([]);
const formOpen = ref(false);
const editingId = ref<string | null>(null);
const deleteTarget = ref<PaymentOfferItem | null>(null);

const form = reactive<{
  type: PaymentOfferType;
  name: string;
  description: string;
  priceRubles: number;
  priceCoins: number;
  rewardCoins: number;
  rewardItemId: string;
  isActive: boolean;
  sortOrder: number;
}>({
  type: 'COIN_PACK',
  name: '',
  description: '',
  priceRubles: 0,
  priceCoins: 0,
  rewardCoins: 0,
  rewardItemId: '',
  isActive: true,
  sortOrder: 0,
});

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Укажите название.')
    .max(70, 'Слишком длинно.'),
  description: z.string().trim().max(2000, 'Слишком длинно.').optional(),
  priceRubles: z.number().min(0).max(1_000_000),
  priceCoins: z.number().int().min(0).max(2_000_000_000),
  rewardCoins: z.number().int().min(0).max(2_000_000_000),
  sortOrder: z.number().int().min(0).max(10_000),
});

const { visibleErrors, touch, validate, reset } = useZodForm(form, schema);

const typeOptions = PAYMENT_OFFER_TYPES.map((value) => ({
  value,
  label: PAYMENT_OFFER_TYPE_LABELS[value],
}));

const title = computed(() =>
  editingId.value ? 'Редактирование предложения' : 'Новое предложение',
);

function openCreate(): void {
  editingId.value = null;
  form.type = 'COIN_PACK';
  form.name = '';
  form.description = '';
  form.priceRubles = 0;
  form.priceCoins = 0;
  form.rewardCoins = 0;
  form.rewardItemId = '';
  form.isActive = true;
  form.sortOrder = 0;
  reset();
  formOpen.value = true;
}

function openEdit(item: PaymentOfferItem): void {
  editingId.value = item.id;
  form.type = item.type;
  form.name = item.name;
  form.description = item.description ?? '';
  form.priceRubles = item.priceCents === null ? 0 : item.priceCents / 100;
  form.priceCoins = item.priceCoins ?? 0;
  form.rewardCoins = item.rewardCoins;
  form.rewardItemId = item.rewardItemId ?? '';
  form.isActive = item.isActive;
  form.sortOrder = item.sortOrder;
  reset();
  formOpen.value = true;
}

function changeType(event: Event): void {
  form.type = (event.target as HTMLSelectElement).value as PaymentOfferType;
}

function buildPayload(): CreatePaymentOfferInput {
  const usesCoins = form.type === 'COIN_PURCHASE' || form.priceCoins > 0;

  return {
    type: form.type,
    name: form.name.trim(),
    description: form.description.trim() || null,
    priceCents:
      form.type === 'COIN_PACK'
        ? Math.round(form.priceRubles * 100)
        : form.priceRubles > 0
          ? Math.round(form.priceRubles * 100)
          : null,
    priceCoins: usesCoins ? form.priceCoins : null,
    rewardCoins: form.rewardCoins,
    rewardItemId: form.rewardItemId || null,
    isActive: form.isActive,
    sortOrder: form.sortOrder,
  };
}

async function submit(): Promise<void> {
  if (!validate()) {
    return;
  }

  const payload = buildPayload();
  const result = editingId.value
    ? await store.update(editingId.value, payload)
    : await store.create(payload);

  if (result) {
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

async function loadCosmetics(): Promise<void> {
  try {
    const result = await getAdminCosmetics({ page: 1, limit: 100 });

    cosmetics.value = result.cosmetics;
  } catch {
    // Список предметов нужен только для награды.
  }
}

onMounted(() => {
  void store.load();
  void loadCosmetics();
});
</script>

<template>
  <div>
    <PageTitle
      title="Платёжные предложения"
      subtitle="Наборы монет, боксы и покупки за монеты."
    >
      <template #aside>
        <div class="flex gap-2">
          <AppButton
            variant="soft"
            size="sm"
            :loading="loading"
            @click="store.load"
          >
            Обновить
          </AppButton>
          <AppButton size="sm" @click="openCreate">Создать</AppButton>
        </div>
      </template>
    </PageTitle>

    <div v-if="loading && items.length === 0" class="grid gap-3 sm:grid-cols-2">
      <div
        v-for="index in 4"
        :key="index"
        class="h-32 animate-pulse rounded-[24px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="items.length === 0"
      icon="bag"
      title="Предложений пока нет"
      description="Создайте набор монет, бокс или покупку за монеты."
    />

    <div v-else class="grid gap-3 sm:grid-cols-2">
      <AppCard v-for="item in items" :key="item.id" class="flex flex-col gap-2">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="text-[10px] font-bold uppercase tracking-wide text-muted">
              {{ item.typeLabel }}
            </p>
            <h3 class="mt-1 text-sm font-extrabold text-ink">
              {{ item.name }}
            </h3>
          </div>
          <span
            class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
            :class="
              item.isActive
                ? 'bg-moss/20 text-moss-dark'
                : 'bg-clay/25 text-danger-ink'
            "
          >
            {{ item.isActive ? 'Активно' : 'Выключено' }}
          </span>
        </div>

        <p
          v-if="item.description"
          class="line-clamp-2 text-[11px] leading-relaxed text-muted"
        >
          {{ item.description }}
        </p>

        <ul class="flex flex-wrap gap-1.5 text-[10px] font-semibold text-muted">
          <li class="rounded-full bg-cream px-2 py-0.5">
            {{
              item.priceCents !== null
                ? `${(item.priceCents / 100).toLocaleString('ru-RU')} ₽`
                : `${item.priceCoins ?? 0} монет`
            }}
          </li>
          <li class="rounded-full bg-cream px-2 py-0.5">
            +{{ item.rewardCoins }} монет
          </li>
          <li v-if="item.rewardItem" class="rounded-full bg-cream px-2 py-0.5">
            {{ item.rewardItem.name }}
          </li>
        </ul>

        <div
          class="mt-auto flex items-center justify-between gap-2 border-t border-ink/10 pt-2"
        >
          <span class="text-[10px] text-muted">
            {{ formatDateTime(item.createdAt) }}
          </span>
          <div class="flex gap-1.5">
            <AppButton variant="soft" size="sm" @click="openEdit(item)">
              Изменить
            </AppButton>
            <AppButton variant="danger" size="sm" @click="deleteTarget = item">
              Удалить
            </AppButton>
          </div>
        </div>
      </AppCard>
    </div>

    <ModalDialog
      :open="formOpen"
      :title="title"
      description="Настройте цену и награду предложения."
      @close="formOpen = false"
    >
      <form class="space-y-3" novalidate @submit.prevent="submit">
        <label class="block">
          <span class="field-label">Тип</span>
          <select
            :value="form.type"
            class="field-input mt-1.5"
            @change="changeType"
          >
            <option
              v-for="option in typeOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </label>

        <label class="block">
          <span class="field-label">Название</span>
          <input
            v-model="form.name"
            maxlength="70"
            class="field-input mt-1.5"
            @input="touch('name')"
          />
          <span
            v-if="visibleErrors.name"
            class="mt-1 block text-[11px] font-medium text-danger-ink"
          >
            {{ visibleErrors.name }}
          </span>
        </label>

        <label class="block">
          <span class="field-label">Описание</span>
          <textarea
            v-model="form.description"
            rows="3"
            maxlength="2000"
            class="field-input mt-1.5 resize-none"
            @input="touch('description')"
          />
        </label>

        <div class="grid grid-cols-2 gap-2">
          <label class="block">
            <span class="field-label">Цена, ₽</span>
            <input
              v-model.number="form.priceRubles"
              type="number"
              min="0"
              class="field-input mt-1.5"
              @input="touch('priceRubles')"
            />
          </label>
          <label class="block">
            <span class="field-label">Цена, монет</span>
            <input
              v-model.number="form.priceCoins"
              type="number"
              min="0"
              class="field-input mt-1.5"
              @input="touch('priceCoins')"
            />
          </label>
        </div>

        <div class="grid grid-cols-2 gap-2">
          <label class="block">
            <span class="field-label">Награда, монет</span>
            <input
              v-model.number="form.rewardCoins"
              type="number"
              min="0"
              class="field-input mt-1.5"
              @input="touch('rewardCoins')"
            />
          </label>
          <label class="block">
            <span class="field-label">Сортировка</span>
            <input
              v-model.number="form.sortOrder"
              type="number"
              min="0"
              class="field-input mt-1.5"
              @input="touch('sortOrder')"
            />
          </label>
        </div>

        <label class="block">
          <span class="field-label">Предмет в награду</span>
          <select v-model="form.rewardItemId" class="field-input mt-1.5">
            <option value="">Без предмета</option>
            <option
              v-for="cosmetic in cosmetics"
              :key="cosmetic.id"
              :value="cosmetic.id"
            >
              {{ cosmetic.name }}
            </option>
          </select>
        </label>

        <label
          class="flex items-center gap-2 text-xs font-semibold text-ink/80"
        >
          <input v-model="form.isActive" type="checkbox" />
          Показывать в магазине
        </label>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="saving" block>
            Сохранить
          </AppButton>
          <AppButton variant="soft" @click="formOpen = false">
            Отмена
          </AppButton>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog
      :open="deleteTarget !== null"
      title="Удалить предложение?"
      description="История покупок сохранится."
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
        <AppButton variant="soft" @click="deleteTarget = null">
          Отмена
        </AppButton>
      </div>
    </ModalDialog>
  </div>
</template>
