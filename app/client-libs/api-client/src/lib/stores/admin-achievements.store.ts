import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  createAdminAchievement,
  deleteAdminAchievement,
  getAdminAchievements,
  updateAdminAchievement,
} from '../admin-achievements.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type {
  AdminAchievement,
  AdminAchievementsQuery,
} from '../admin-achievements.api';
import type {
  AchievementCondition,
  CreateAchievementAdminInput,
  PaginationMeta,
  UpdateAchievementAdminInput,
} from '@org/types';

const PAGE_LIMIT = 10;

export const useAdminAchievementsStore = defineStore(
  'admin-achievements',
  () => {
    const items = ref<AdminAchievement[]>([]);
    const pagination = ref<PaginationMeta | null>(null);
    const page = ref(1);
    const search = ref('');
    const conditionType = ref<AchievementCondition | null>(null);
    const loading = ref(false);
    const saving = ref(false);

    function buildQuery(): AdminAchievementsQuery {
      const normalized = search.value.trim();

      return {
        page: page.value,
        limit: PAGE_LIMIT,
        ...(normalized.length >= 3 ? { search: normalized } : {}),
        ...(conditionType.value
          ? { conditionType: conditionType.value }
          : {}),
      };
    }

    async function load(): Promise<void> {
      loading.value = true;

      try {
        const result = await getAdminAchievements(buildQuery());

        items.value = result.achievements;
        pagination.value = result.pagination;
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));
      } finally {
        loading.value = false;
      }
    }

    async function create(
      input: CreateAchievementAdminInput,
    ): Promise<boolean> {
      saving.value = true;

      try {
        await createAdminAchievement(input);
        useUiStore().notify('Достижение создано.');
        page.value = 1;
        await load();

        return true;
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));

        return false;
      } finally {
        saving.value = false;
      }
    }

    async function update(
      achievementId: string,
      input: UpdateAchievementAdminInput,
    ): Promise<boolean> {
      saving.value = true;

      try {
        await updateAdminAchievement(achievementId, input);
        useUiStore().notify('Достижение обновлено.');
        await load();

        return true;
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));

        return false;
      } finally {
        saving.value = false;
      }
    }

    async function remove(achievementId: string): Promise<boolean> {
      saving.value = true;

      try {
        await deleteAdminAchievement(achievementId);
        useUiStore().notify('Достижение удалено.');

        if (items.value.length === 1 && page.value > 1) {
          page.value -= 1;
        }

        await load();

        return true;
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));

        return false;
      } finally {
        saving.value = false;
      }
    }

    function setPage(next: number): void {
      page.value = next;
      void load();
    }

    function setSearch(value: string): void {
      search.value = value;
      page.value = 1;
      void load();
    }

    function setCondition(value: AchievementCondition | null): void {
      conditionType.value = value;
      page.value = 1;
      void load();
    }

    function reset(): void {
      items.value = [];
      pagination.value = null;
      page.value = 1;
      search.value = '';
      conditionType.value = null;
    }

    return {
      items,
      pagination,
      page,
      search,
      conditionType,
      loading,
      saving,
      load,
      create,
      update,
      remove,
      setPage,
      setSearch,
      setCondition,
      reset,
    };
  },
);
