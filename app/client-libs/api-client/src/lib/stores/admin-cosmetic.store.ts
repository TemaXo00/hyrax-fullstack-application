import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  createAdminCosmetic,
  deleteAdminCosmetic,
  getAdminCosmetics,
  updateAdminCosmetic,
} from '../admin-shop.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminCosmetic } from '../admin-shop.api';
import type {
  CreateCosmeticAdminInput,
  PaginationInput,
  PaginationMeta,
  UpdateCosmeticAdminInput,
} from '@org/types';

const PAGE_LIMIT = 10;
const OPTIONS_LIMIT = 100;

export const useAdminCosmeticStore = defineStore('admin-cosmetic', () => {
  const items = ref<AdminCosmetic[]>([]);
  const pagination = ref<PaginationMeta | null>(null);
  const page = ref(1);
  const search = ref('');
  const loading = ref(false);
  const saving = ref(false);

  const options = ref<AdminCosmetic[]>([]);
  const optionsLoading = ref(false);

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
      const result = await getAdminCosmetics(buildQuery());

      items.value = result.cosmetics;
      pagination.value = result.pagination;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function loadOptions(): Promise<void> {
    optionsLoading.value = true;

    try {
      const result = await getAdminCosmetics({
        page: 1,
        limit: OPTIONS_LIMIT,
      });

      options.value = result.cosmetics;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      optionsLoading.value = false;
    }
  }

  async function create(input: CreateCosmeticAdminInput): Promise<boolean> {
    saving.value = true;

    try {
      await createAdminCosmetic(input);
      useUiStore().notify('Позиция косметики создана.');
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
    cosmeticId: string,
    input: UpdateCosmeticAdminInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await updateAdminCosmetic(cosmeticId, input);
      useUiStore().notify('Позиция косметики обновлена.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function remove(cosmeticId: string): Promise<boolean> {
    saving.value = true;

    try {
      await deleteAdminCosmetic(cosmeticId);
      useUiStore().notify('Позиция косметики удалена.');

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
    options.value = [];
  }

  return {
    items,
    pagination,
    page,
    search,
    loading,
    saving,
    options,
    optionsLoading,
    load,
    loadOptions,
    create,
    update,
    remove,
    setPage,
    setSearch,
    reset,
  };
});
