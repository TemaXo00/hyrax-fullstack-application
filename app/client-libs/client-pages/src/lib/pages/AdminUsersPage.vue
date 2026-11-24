<script setup lang="ts">
import { useAdminUsersStore, useAuthStore } from '@org/api-client';
import { formatDateTime } from '@org/client-core';
import {
  AppButton,
  AppCard,
  AppIcon,
  EmptyState,
  ModalDialog,
  PageTitle,
  Pager,
} from '@org/client-ui';
import { USER_ROLES, USER_ROLE_LABELS } from '@org/types';
import { storeToRefs } from 'pinia';
import { onMounted, reactive, ref } from 'vue';

import type { AdminUser } from '@org/api-client';
import type { UserRole } from '@org/types';

type RoleFilter = UserRole | 'ALL';
type BlockedFilter = 'ALL' | 'BLOCKED' | 'ACTIVE';

const store = useAdminUsersStore();
const {
  items,
  pagination,
  page,
  loading,
  saving,
  sessions,
  sessionsLoading,
} = storeToRefs(store);

const auth = useAuthStore();
const { user: currentUser } = storeToRefs(auth);

const searchInput = ref('');
const roleFilter = ref('ALL');
const blockedFilter = ref('ALL');

const blockTarget = ref<AdminUser | null>(null);
const roleTarget = ref<AdminUser | null>(null);
const sessionsTarget = ref<AdminUser | null>(null);
const nextRole = ref('PLAYER');

const blockForm = reactive({ blockReason: '', days: 7 });
const blockError = ref<string | null>(null);

const roleFilterOptions: Array<{ value: RoleFilter; label: string }> = [
  { value: 'ALL', label: 'Все роли' },
  ...USER_ROLES.map((role) => ({
    value: role,
    label: USER_ROLE_LABELS[role],
  })),
];

const blockedOptions: Array<{ value: BlockedFilter; label: string }> = [
  { value: 'ALL', label: 'Все статусы' },
  { value: 'ACTIVE', label: 'Активные' },
  { value: 'BLOCKED', label: 'Заблокированные' },
];

function applySearch(): void {
  store.setSearch(searchInput.value);
}

function applyRole(): void {
  store.setRole(
    roleFilter.value === 'ALL' ? null : (roleFilter.value as UserRole),
  );
}

function applyBlocked(): void {
  store.setIsBlocked(
    blockedFilter.value === 'ALL'
      ? null
      : blockedFilter.value === 'BLOCKED',
  );
}

function isSelf(user: AdminUser): boolean {
  return currentUser.value?.id === user.id;
}

function openBlock(user: AdminUser): void {
  blockTarget.value = user;
  blockForm.blockReason = '';
  blockForm.days = 7;
  blockError.value = null;
}

async function submitBlock(): Promise<void> {
  if (!blockTarget.value) {
    return;
  }

  const reason = blockForm.blockReason.trim();

  if (reason.length < 3) {
    blockError.value = 'Причина должна быть не короче 3 символов.';
    return;
  }

  if (!Number.isFinite(blockForm.days) || blockForm.days < 1) {
    blockError.value = 'Срок блокировки должен быть не меньше одного дня.';
    return;
  }

  const blockedUntil = new Date(
    Date.now() + blockForm.days * 24 * 60 * 60 * 1000,
  ).toISOString();

  const success = await store.block(blockTarget.value.id, {
    blockReason: reason,
    blockedUntil,
  });

  if (success) {
    blockTarget.value = null;
  }
}

function unblock(user: AdminUser): void {
  void store.unblock(user.id);
}

function openRole(user: AdminUser): void {
  roleTarget.value = user;
  nextRole.value = user.role === 'ADMIN' ? 'PLAYER' : 'ADMIN';
}

async function submitRole(): Promise<void> {
  if (!roleTarget.value) {
    return;
  }

  const success = await store.changeRole(
    roleTarget.value.id,
    nextRole.value as UserRole,
  );

  if (success) {
    roleTarget.value = null;
  }
}

function openSessions(user: AdminUser): void {
  sessionsTarget.value = user;
  void store.loadSessions(user.id);
}

async function revokeSessions(): Promise<void> {
  if (!sessionsTarget.value) {
    return;
  }

  await store.revokeSessions(sessionsTarget.value.id);
}

onMounted(() => {
  void store.load();
});
</script>

<template>
  <div>
    <PageTitle
      title="Пользователи"
      subtitle="Роли, блокировки и активные сессии игроков."
    >
      <template #aside>
        <AppButton
          variant="soft"
          size="sm"
          :loading="loading"
          @click="store.load()"
        >
          Обновить
        </AppButton>
      </template>
    </PageTitle>

    <div class="mb-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto]">
      <div class="flex items-center gap-2">
        <input
          v-model="searchInput"
          type="search"
          placeholder="Поиск по никнейму"
          class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-moss"
          @keyup.enter="applySearch"
        />
        <AppButton variant="soft" size="sm" @click="applySearch">
          Найти
        </AppButton>
      </div>

      <select
        v-model="roleFilter"
        class="rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition focus:border-moss"
        @change="applyRole"
      >
        <option
          v-for="option in roleFilterOptions"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>

      <select
        v-model="blockedFilter"
        class="rounded-2xl border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink outline-none transition focus:border-moss"
        @change="applyBlocked"
      >
        <option
          v-for="option in blockedOptions"
          :key="option.value"
          :value="option.value"
        >
          {{ option.label }}
        </option>
      </select>
    </div>

    <div v-if="loading && items.length === 0" class="space-y-2">
      <div
        v-for="index in 4"
        :key="index"
        class="h-24 animate-pulse rounded-[28px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="items.length === 0"
      icon="paw"
      title="Пользователи не найдены"
      description="Измените строку поиска или сбросьте фильтры."
    />

    <AppCard v-else :padded="false" class="overflow-hidden">
      <div class="divide-y divide-ink/10">
        <div
          v-for="user in items"
          :key="user.id"
          class="flex flex-col gap-3 px-4 py-4 sm:px-5 lg:flex-row lg:items-center"
        >
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="truncate text-sm font-bold text-ink">
                {{ user.nickname }}
              </span>
              <span
                class="rounded-full border border-ink/15 bg-lilac/50 px-2 py-0.5 text-[10px] font-bold text-ink/70"
              >
                {{ user.roleLabel }}
              </span>
              <span
                :class="[
                  'rounded-full px-2 py-0.5 text-[10px] font-bold',
                  user.isBlocked
                    ? 'bg-clay/20 text-[#7a3d31]'
                    : 'bg-moss/20 text-[#405a32]',
                ]"
              >
                {{ user.isBlocked ? 'Заблокирован' : 'Активен' }}
              </span>
              <span
                v-if="isSelf(user)"
                class="rounded-full bg-butter/70 px-2 py-0.5 text-[10px] font-bold text-ink/70"
              >
                Это вы
              </span>
            </div>

            <p class="mt-1 text-[11px] text-muted">
              Регистрация: {{ formatDateTime(user.createdAt) }} · Последний
              вход: {{ formatDateTime(user.lastLoginAt) }}
            </p>

            <p
              v-if="user.isBlocked"
              class="mt-1 text-[11px] font-medium text-[#7a3d31]"
            >
              Причина: {{ user.blockReason ?? '—' }} · до
              {{ formatDateTime(user.blockedUntil) }}
            </p>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <AppButton
              variant="soft"
              size="sm"
              @click="openSessions(user)"
            >
              <AppIcon name="clock" :size="14" />
              Сессии
            </AppButton>
            <AppButton
              variant="soft"
              size="sm"
              :disabled="isSelf(user)"
              @click="openRole(user)"
            >
              Роль
            </AppButton>
            <AppButton
              v-if="user.isBlocked"
              size="sm"
              :disabled="saving"
              @click="unblock(user)"
            >
              Разблокировать
            </AppButton>
            <AppButton
              v-else
              variant="danger"
              size="sm"
              :disabled="isSelf(user) || saving"
              @click="openBlock(user)"
            >
              Заблокировать
            </AppButton>
          </div>
        </div>
      </div>
    </AppCard>

    <Pager
      :page="page"
      :total-pages="pagination?.totalPages ?? 1"
      @change="store.setPage"
    />

    <ModalDialog
      :open="blockTarget !== null"
      title="Блокировка пользователя"
      :description="
        blockTarget
          ? `Все сессии ${blockTarget.nickname} будут отозваны.`
          : ''
      "
      @close="blockTarget = null"
    >
      <form class="space-y-3" @submit.prevent="submitBlock">
        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Причина
          </span>
          <textarea
            v-model="blockForm.blockReason"
            rows="3"
            placeholder="Например: нарушение правил"
            class="w-full resize-none rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-moss"
          />
        </label>

        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Срок, дней
          </span>
          <input
            v-model.number="blockForm.days"
            type="number"
            min="1"
            max="3650"
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
          />
        </label>

        <p
          v-if="blockError"
          class="rounded-2xl border border-clay/40 bg-[#f9e4df] px-3 py-2 text-xs font-medium text-[#7a3d31]"
        >
          {{ blockError }}
        </p>

        <div class="flex gap-2">
          <AppButton type="submit" variant="danger" :loading="saving" block>
            Заблокировать
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="saving"
            block
            @click="blockTarget = null"
          >
            Отмена
          </AppButton>
        </div>
      </form>
    </ModalDialog>

    <ModalDialog
      :open="roleTarget !== null"
      title="Смена роли"
      :description="
        roleTarget
          ? `Текущая роль ${roleTarget.nickname}: ${roleTarget.roleLabel}.`
          : ''
      "
      @close="roleTarget = null"
    >
      <div class="space-y-3">
        <label class="block">
          <span class="mb-1 block text-xs font-semibold text-ink/80">
            Новая роль
          </span>
          <select
            v-model="nextRole"
            class="w-full rounded-2xl border border-ink/20 bg-paper px-3.5 py-2.5 text-sm text-ink outline-none transition focus:border-moss"
          >
            <option v-for="role in USER_ROLES" :key="role" :value="role">
              {{ USER_ROLE_LABELS[role] }}
            </option>
          </select>
        </label>

        <div class="flex gap-2">
          <AppButton :loading="saving" block @click="submitRole">
            Сохранить
          </AppButton>
          <AppButton
            variant="soft"
            :disabled="saving"
            block
            @click="roleTarget = null"
          >
            Отмена
          </AppButton>
        </div>
      </div>
    </ModalDialog>

    <ModalDialog
      :open="sessionsTarget !== null"
      title="Сессии пользователя"
      :description="
        sessionsTarget
          ? `Активные сессии ${sessionsTarget.nickname}.`
          : ''
      "
      @close="sessionsTarget = null"
    >
      <div v-if="sessionsLoading" class="space-y-2">
        <div
          v-for="index in 3"
          :key="index"
          class="h-14 animate-pulse rounded-2xl bg-cream/70"
        />
      </div>

      <EmptyState
        v-else-if="sessions.length === 0"
        icon="star"
        title="Сессий нет"
        description="У пользователя нет активных сессий."
      />

      <ul v-else class="space-y-2">
        <li
          v-for="session in sessions"
          :key="session.id"
          class="rounded-2xl border border-ink/15 bg-cream/50 px-3.5 py-3"
        >
          <div class="flex items-center justify-between gap-2">
            <p class="truncate text-xs font-bold text-ink">
              {{ session.localName || 'Без названия' }}
            </p>
            <span
              v-if="session.isCurrent"
              class="rounded-full bg-moss/20 px-2 py-0.5 text-[10px] font-bold text-[#405a32]"
            >
              Текущая
            </span>
          </div>
          <p class="mt-1 text-[11px] text-muted">
            IP: {{ session.ip }} · {{ formatDateTime(session.createdAt) }}
          </p>
          <p class="mt-0.5 truncate text-[10px] text-muted/80">
            {{ session.userAgent }}
          </p>
        </li>
      </ul>

      <div class="mt-4 flex gap-2">
        <AppButton
          variant="danger"
          :loading="saving"
          :disabled="sessions.length === 0"
          block
          @click="revokeSessions"
        >
          Отозвать все сессии
        </AppButton>
        <AppButton
          variant="soft"
          :disabled="saving"
          block
          @click="sessionsTarget = null"
        >
          Закрыть
        </AppButton>
      </div>
    </ModalDialog>
  </div>
</template>
