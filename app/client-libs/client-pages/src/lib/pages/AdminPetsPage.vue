<script setup lang="ts">
import { useAdminPetsStore } from '@org/api-client';
import { formatNumber } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  CoinPill,
  EmptyState,
  ModalDialog,
  PageTitle,
  Pager,
} from '@org/client-ui';
import { storeToRefs } from 'pinia';
import { onMounted, reactive, ref } from 'vue';

import type { AdminPet } from '@org/api-client';

interface PetForm {
  name: string;
  level: number;
  xp: number;
  hunger: number;
  mood: number;
}

interface StatForm {
  coins: number;
  totalCoinsEarned: number;
  totalClicks: number;
  totalFeeds: number;
  streak: number;
  clickPower: number;
  autoIncome: number;
}

const store = useAdminPetsStore();
const { items, pagination, page, loading, saving } = storeToRefs(store);

const searchInput = ref('');
const minLevelInput = ref<string | number>('');
const maxLevelInput = ref<string | number>('');

const petTarget = ref<AdminPet | null>(null);
const statTarget = ref<AdminPet | null>(null);

const petError = ref<string | null>(null);
const statError = ref<string | null>(null);

const petForm = reactive<PetForm>({
  name: '',
  level: 1,
  xp: 0,
  hunger: 100,
  mood: 100,
});

const statForm = reactive<StatForm>({
  coins: 0,
  totalCoinsEarned: 0,
  totalClicks: 0,
  totalFeeds: 0,
  streak: 0,
  clickPower: 0,
  autoIncome: 0,
});

function parseLevel(value: string | number): number | null {
  const text = String(value).trim();
  const parsed = Number(text);

  return text === '' || !Number.isFinite(parsed) ? null : parsed;
}

function applyFilters(): void {
  store.setFilters({
    search: searchInput.value,
    minLevel: parseLevel(minLevelInput.value),
    maxLevel: parseLevel(maxLevelInput.value),
  });
}

function resetFilters(): void {
  searchInput.value = '';
  minLevelInput.value = '';
  maxLevelInput.value = '';
  store.setFilters({ search: '', minLevel: null, maxLevel: null });
}

function openPet(pet: AdminPet): void {
  petTarget.value = pet;
  petForm.name = pet.name;
  petForm.level = pet.level;
  petForm.xp = pet.xp;
  petForm.hunger = pet.hunger;
  petForm.mood = pet.mood;
  petError.value = null;
}

function openStatistics(pet: AdminPet): void {
  statTarget.value = pet;
  statForm.coins = Number(pet.statistics?.coins ?? 0);
  statForm.totalCoinsEarned = Number(pet.statistics?.totalCoinsEarned ?? 0);
  statForm.totalClicks = Number(pet.statistics?.totalClicks ?? 0);
  statForm.totalFeeds = Number(pet.statistics?.totalFeeds ?? 0);
  statForm.streak = pet.statistics?.streak ?? 0;
  statForm.clickPower = pet.statistics?.clickPower ?? 0;
  statForm.autoIncome = pet.statistics?.autoIncome ?? 0;
  statError.value = null;
}

function validatePet(): string | null {
  if (!petForm.name.trim()) {
    return 'Укажите имя питомца.';
  }

  if (
    !Number.isInteger(petForm.level) ||
    petForm.level < 1 ||
    petForm.level > 100
  ) {
    return 'Уровень должен быть от 1 до 100.';
  }

  if (!Number.isInteger(petForm.xp) || petForm.xp < 0) {
    return 'Опыт должен быть целым неотрицательным числом.';
  }

  if (
    !Number.isInteger(petForm.hunger) ||
    petForm.hunger < 0 ||
    petForm.hunger > 100
  ) {
    return 'Голод должен быть от 0 до 100.';
  }

  if (
    !Number.isInteger(petForm.mood) ||
    petForm.mood < 0 ||
    petForm.mood > 100
  ) {
    return 'Настроение должно быть от 0 до 100.';
  }

  return null;
}

function validateStatistics(): string | null {
  const values = [
    statForm.coins,
    statForm.totalCoinsEarned,
    statForm.totalClicks,
    statForm.totalFeeds,
    statForm.streak,
    statForm.clickPower,
    statForm.autoIncome,
  ];

  if (values.some((value) => !Number.isInteger(value) || value < 0)) {
    return 'Все показатели должны быть целыми неотрицательными числами.';
  }

  return null;
}

async function submitPet(): Promise<void> {
  const target = petTarget.value;

  if (!target) {
    return;
  }

  petError.value = validatePet();

  if (petError.value) {
    return;
  }

  const success = await store.updatePet(target.id, {
    name: petForm.name.trim(),
    level: petForm.level,
    xp: petForm.xp,
    hunger: petForm.hunger,
    mood: petForm.mood,
  });

  if (success) {
    petTarget.value = null;
  }
}

async function submitStatistics(): Promise<void> {
  const target = statTarget.value;

  if (!target) {
    return;
  }

  statError.value = validateStatistics();

  if (statError.value) {
    return;
  }

  const success = await store.updateStatistics(target.id, {
    coins: statForm.coins,
    totalCoinsEarned: statForm.totalCoinsEarned,
    totalClicks: statForm.totalClicks,
    totalFeeds: statForm.totalFeeds,
    streak: statForm.streak,
    clickPower: statForm.clickPower,
    autoIncome: statForm.autoIncome,
  });

  if (success) {
    statTarget.value = null;
  }
}

onMounted(() => {
  void store.load();
});
</script>

<template>
  <div>
    <PageTitle
      title="Питомцы"
      subtitle="Просмотр питомцев игроков и правка показателей."
    />

    <div class="mb-4 flex flex-wrap items-center gap-2.5">
      <div class="flex min-w-56 flex-1 items-center gap-2">
        <input
          v-model="searchInput"
          type="search"
          placeholder="Поиск по имени или владельцу"
          class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
          @keyup.enter="applyFilters"
        />
      </div>

      <div class="flex items-center gap-2">
        <input
          v-model="minLevelInput"
          type="number"
          min="1"
          placeholder="Ур. от"
          class="w-24 rounded-2xl border border-ink/20 bg-paper px-3 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
        />
        <input
          v-model="maxLevelInput"
          type="number"
          min="1"
          placeholder="Ур. до"
          class="w-24 rounded-2xl border border-ink/20 bg-paper px-3 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
        />
      </div>

      <div class="flex gap-2">
        <AppButton size="sm" @click="applyFilters">Найти</AppButton>
        <AppButton variant="soft" size="sm" @click="resetFilters">
          Сбросить
        </AppButton>
      </div>
    </div>

    <div v-if="loading && items.length === 0" class="grid gap-3 lg:grid-cols-2">
      <div
        v-for="index in 4"
        :key="index"
        class="h-44 animate-pulse rounded-[28px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="items.length === 0"
      icon="paw"
      title="Питомцев не найдено"
      description="Измените параметры поиска или дождитесь первых игроков."
    />

    <div v-else class="grid gap-3 lg:grid-cols-2">
      <AppCard v-for="pet in items" :key="pet.id" class="flex flex-col gap-3">
        <div class="flex items-start gap-3">
          <span
            class="grid size-10 shrink-0 place-items-center rounded-full bg-butter/60 text-ink/80"
          >
            <AppIcon name="paw" :size="18" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-bold text-ink">
              {{ pet.name }}
            </p>
            <p class="mt-0.5 truncate text-[11px] text-muted">
              {{ pet.owner.nickname }} · {{ pet.owner.roleLabel }}
            </p>
          </div>
          <CoinPill :value="pet.statistics?.coins ?? 0" size="sm" />
        </div>

        <div class="flex flex-wrap gap-1.5 text-[11px] font-semibold">
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            Уровень: {{ formatNumber(pet.level) }}
          </span>
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            Опыт: {{ formatNumber(pet.xp) }}
          </span>
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            Голод: {{ formatNumber(pet.hunger) }}
          </span>
          <span
            class="rounded-full border border-ink/15 bg-cream/70 px-2.5 py-1 text-ink/70"
          >
            Настроение: {{ formatNumber(pet.mood) }}
          </span>
          <span
            v-if="pet.owner.isBlocked"
            class="rounded-full border border-clay/40 bg-[#f9e4df] px-2.5 py-1 text-[#7a3d31]"
          >
            Владелец заблокирован
          </span>
        </div>

        <div
          class="mt-auto flex flex-wrap items-center justify-end gap-1.5 border-t border-ink/10 pt-3"
        >
          <AppButton variant="soft" size="sm" @click="openPet(pet)">
            Питомец
          </AppButton>
          <AppButton variant="lilac" size="sm" @click="openStatistics(pet)">
            Статистика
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
      :open="petTarget !== null"
      title="Правка питомца"
      description="Изменения применяются сразу и влияют на игровой прогресс."
      @close="petTarget = null"
    >
      <form class="space-y-3" @submit.prevent="submitPet">
        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Имя
          </span>
          <input
            v-model="petForm.name"
            type="text"
            maxlength="40"
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
          />
        </label>

        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Уровень
            </span>
            <input
              v-model.number="petForm.level"
              type="number"
              min="1"
              max="100"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Опыт
            </span>
            <input
              v-model.number="petForm.xp"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Голод
            </span>
            <input
              v-model.number="petForm.hunger"
              type="number"
              min="0"
              max="100"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Настроение
            </span>
            <input
              v-model.number="petForm.mood"
              type="number"
              min="0"
              max="100"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>
        </div>

        <p
          v-if="petError"
          class="rounded-2xl border border-clay/40 bg-[#f9e4df] px-3 py-2 text-xs font-medium text-[#7a3d31]"
        >
          {{ petError }}
        </p>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="saving" block>
            Сохранить
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="saving"
            block
            @click="petTarget = null"
          >
            Отмена
          </AppButton>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog
      :open="statTarget !== null"
      title="Статистика владельца"
      description="Монеты, клики и бонусы питомца."
      @close="statTarget = null"
    >
      <form class="space-y-3" @submit.prevent="submitStatistics">
        <div class="grid gap-3 sm:grid-cols-2">
          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Монеты
            </span>
            <input
              v-model.number="statForm.coins"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Всего заработано
            </span>
            <input
              v-model.number="statForm.totalCoinsEarned"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Клики
            </span>
            <input
              v-model.number="statForm.totalClicks"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Кормления
            </span>
            <input
              v-model.number="statForm.totalFeeds"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Серия
            </span>
            <input
              v-model.number="statForm.streak"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Сила клика
            </span>
            <input
              v-model.number="statForm.clickPower"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>

          <label class="block">
            <span class="mb-1 block text-xs font-semibold text-ink/80">
              Пассивный доход
            </span>
            <input
              v-model.number="statForm.autoIncome"
              type="number"
              min="0"
              class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
            />
          </label>
        </div>

        <p
          v-if="statError"
          class="rounded-2xl border border-clay/40 bg-[#f9e4df] px-3 py-2 text-xs font-medium text-[#7a3d31]"
        >
          {{ statError }}
        </p>

        <div class="flex gap-2 pt-1">
          <AppButton type="submit" :loading="saving" block>
            Сохранить
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="saving"
            block
            @click="statTarget = null"
          >
            Отмена
          </AppButton>
        </div>
      </form>
    </ModalDialog>
  </div>
</template>
