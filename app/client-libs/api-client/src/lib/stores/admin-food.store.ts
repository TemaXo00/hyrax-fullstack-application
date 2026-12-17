import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  createAdminFood,
  deleteAdminFood,
  getAdminFoods,
  updateAdminFood,
} from '../admin-shop.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminFood } from '../admin-shop.api';
import type {
  CreateFoodAdminInput,
  PaginationInput,
  PaginationMeta,
  UpdateFoodAdminInput,
} from '@org/types';

const PAGE_LIMIT = 10;

export const useAdminFoodStore = defineStore('admin-food', () => {
  const items = ref<AdminFood[]>([]);
  const pagination = ref<PaginationMeta | null>(null);
  const page = ref(1);
  const search = ref('');
  const loading = ref(false);
  const saving = ref(false);

  function buildQuery(): PaginationInput {
    const normalized = search.value.trim();

    return {
      page: page.value,
      limit: PAGE_LIMIT,
      ...(normalized.length >= 3 ? { search: normalized } : {}),
    };
  }

  async function load(): Promise<void> {
    loading.value = true;

    try {
      const result = await getAdminFoods(buildQuery());

      items.value = result.foods;
      pagination.value = result.pagination;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function create(input: CreateFoodAdminInput): Promise<boolean> {
    saving.value = true;

    try {
      await createAdminFood(input);
      useUiStore().notify('Позиция еды создана.');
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
    foodId: string,
    input: UpdateFoodAdminInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await updateAdminFood(foodId, input);
      useUiStore().notify('Позиция еды обновлена.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function remove(foodId: string): Promise<boolean> {
    saving.value = true;

    try {
      await deleteAdminFood(foodId);
      useUiStore().notify('Позиция еды удалена.');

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

  function reset(): void {
    items.value = [];
    pagination.value = null;
    page.value = 1;
    search.value = '';
  }

  return {
    items,
    pagination,
    page,
    search,
    loading,
    saving,
    load,
    create,
    update,
    remove,
    setPage,
    setSearch,
    reset,
  };
});
