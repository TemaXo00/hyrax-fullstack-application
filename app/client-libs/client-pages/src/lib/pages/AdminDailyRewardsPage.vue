<script setup lang="ts">
import { useAdminDailyRewardsStore } from '@org/api-client';
import { formatNumber } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  CoinPill,
  EmptyState,
  ModalDialog,
  PageTitle,
} from '@org/client-ui';
import { storeToRefs } from 'pinia';
import { computed, onMounted, reactive, ref } from 'vue';

import type { AdminDailyReward } from '@org/api-client';

const store = useAdminDailyRewardsStore();
const { rewards, cosmetics, loading, saving } = storeToRefs(store);

const formOpen = ref(false);
const editingDay = ref<number | null>(null);
const deleteTarget = ref<AdminDailyReward | null>(null);
const formError = ref<string | null>(null);

const form = reactive<{
  dayNumber: number;
  rewardCoins: number;
  rewardItemId: string;
}>({
  dayNumber: 1,
  rewardCoins: 0,
  rewardItemId: '',
});

const sortedRewards = computed(() =>
  [...rewards.value].sort((a, b) => a.dayNumber - b.dayNumber),
);

const editingReward = computed<AdminDailyReward | null>(() => {
  if (editingDay.value === null) {
    return null;
  }

  return (
    sortedRewards.value.find(
      (reward) => reward.dayNumber === editingDay.value,
    ) ?? null
  );
});

const modalTitle = computed(() =>
  editingDay.value === null
    ? 'Новая награда дня'
    : `Награда за день ${editingDay.value}`,
);

function itemName(reward: AdminDailyReward): string {
  return reward.rewardItem?.name ?? 'Без предмета';
}

function rewardItemLabel(reward: AdminDailyReward): string {
  return reward.rewardItem?.rarityLabel ?? 'Без предмета';
}

function openCreate(): void {
  editingDay.value = null;
  form.dayNumber = nextFreeDay();
  form.rewardCoins = 0;
  form.rewardItemId = '';
  formError.value = null;
  formOpen.value = true;
}

function nextFreeDay(): number {
  const used = new Set(rewards.value.map((reward) => reward.dayNumber));

  for (let day = 1; day <= 7; day += 1) {
    if (!used.has(day)) {
      return day;
    }
  }

  return 1;
}

function openEdit(reward: AdminDailyReward): void {
  editingDay.value = reward.dayNumber;
  form.dayNumber = reward.dayNumber;
  form.rewardCoins = reward.rewardCoins;
  form.rewardItemId = reward.rewardItem?.id ?? '';
  formError.value = null;
  formOpen.value = true;
}

function changeRewardItem(event: Event): void {
  form.rewardItemId = (event.target as HTMLSelectElement).value;
}

function validate(): string | null {
  if (
    !Number.isInteger(form.dayNumber) ||
    form.dayNumber < 1 ||
    form.dayNumber > 7
  ) {
    return 'День цикла должен быть от 1 до 7.';
  }

  if (!Number.isInteger(form.rewardCoins) || form.rewardCoins < 0) {
    return 'Награда должна быть целым неотрицательным числом.';
  }

  return null;
}

async function submit(): Promise<void> {
  formError.value = validate();

  if (formError.value) {
    return;
  }

  if (editingDay.value === null) {
    const created = await store.create({
      dayNumber: form.dayNumber,
      rewardCoins: form.rewardCoins,
      rewardItemId: form.rewardItemId || null,
    });

    if (created) {
      formOpen.value = false;
    }

    return;
  }

  const success = await store.update(editingDay.value, {
    rewardCoins: form.rewardCoins,
    rewardItemId: form.rewardItemId || null,
  });

  if (success) {
    formOpen.value = false;
  }
}

async function confirmDelete(): Promise<void> {
  if (!deleteTarget.value) {
    return;
  }

  const success = await store.remove(deleteTarget.value.dayNumber);

  if (success) {
    deleteTarget.value = null;
  }
}

function reload(): void {
  void store.load();
  void store.loadCosmetics();
}

onMounted(reload);
</script>

<template>
  <div>
    <PageTitle
      title="Ежедневные награды"
      subtitle="Монеты и предметы за каждый день цикла."
    >
      <template #aside>
        <div class="flex gap-2">
          <AppButton
            variant="soft"
            size="sm"
            :loading="loading"
            @click="reload"
          >
            Обновить
          </AppButton>
          <AppButton size="sm" @click="openCreate">Создать</AppButton>
        </div>
      </template>
    </PageTitle>

    <div
      v-if="loading && rewards.length === 0"
      class="grid gap-3 sm:grid-cols-2"
    >
      <div
        v-for="index in 4"
        :key="index"
        class="h-36 animate-pulse rounded-[28px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="rewards.length === 0"
      icon="star"
      title="Награды не настроены"
      description="Создайте первый день цикла — это можно сделать прямо здесь."
    />

    <div v-else class="grid gap-3 sm:grid-cols-2">
      <AppCard
        v-for="reward in sortedRewards"
        :key="reward.id"
        class="flex flex-col gap-3"
      >
        <div class="flex items-start gap-3">
          <span
            class="grid size-10 shrink-0 place-items-center rounded-full bg-lilac/60 text-ink/80"
          >
            <AppIcon name="star" :size="18" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-sm font-bold text-ink">
              День {{ reward.dayNumber }}
            </p>
            <p class="mt-0.5 truncate text-[11px] text-muted">
              {{ itemName(reward) }}
            </p>
          </div>
          <CoinPill :value="reward.rewardCoins" size="sm" />
        </div>

        <div class="flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            Монеты: {{ formatNumber(reward.rewardCoins) }}
          </span>
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            {{ rewardItemLabel(reward) }}
          </span>
        </div>

        <div
          class="mt-auto flex items-center justify-end gap-1.5 border-t border-ink/10 pt-3"
        >
          <AppButton variant="soft" size="sm" @click="openEdit(reward)">
            Изменить
          </AppButton>
          <AppButton variant="danger" size="sm" @click="deleteTarget = reward">
            Удалить
          </AppButton>
        </div>
      </AppCard>
    </div>

    <ModalDialog
      :open="formOpen"
      :title="modalTitle"
      description="Настройте монеты и предмет за этот день цикла."
      @close="formOpen = false"
    >
      <form class="space-y-3" @submit.prevent="submit">
        <label v-if="editingDay === null" class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            День цикла (1–7)
          </span>
          <input
            v-model.number="form.dayNumber"
            type="number"
            min="1"
            max="7"
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
          />
        </label>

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

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Предмет за день
          </span>
          <select
            :value="form.rewardItemId"
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            @change="changeRewardItem"
          >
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

        <p
          v-if="editingReward?.rewardItem"
          class="rounded-2xl border border-ink/15 bg-cream/70 px-3 py-2 text-xs text-muted"
        >
          Текущий предмет:
          {{ editingReward.rewardItem.name }}
          ({{ editingReward.rewardItem.rarityLabel }})
        </p>

        <p
          v-if="formError"
          class="rounded-2xl border border-clay/40 bg-danger px-3 py-2 text-xs font-medium text-danger-ink"
        >
          {{ formError }}
        </p>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="saving" block>
            Сохранить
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
      title="Удалить награду?"
      description="День исчезнет из календаря ежедневных наград."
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
