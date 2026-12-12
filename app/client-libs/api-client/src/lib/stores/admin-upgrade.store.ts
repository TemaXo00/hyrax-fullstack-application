import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  createAdminUpgrade,
  deleteAdminUpgrade,
  getAdminUpgrades,
  updateAdminUpgrade,
} from '../admin-shop.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminUpgrade } from '../admin-shop.api';
import type {
  CreateUpgradeAdminInput,
  PaginationInput,
  PaginationMeta,
  UpdateUpgradeAdminInput,
} from '@org/types';

const PAGE_LIMIT = 10;

export const useAdminUpgradeStore = defineStore('admin-upgrade', () => {
  const items = ref<AdminUpgrade[]>([]);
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
      const result = await getAdminUpgrades(buildQuery());

      items.value = result.upgrades;
      pagination.value = result.pagination;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function create(input: CreateUpgradeAdminInput): Promise<boolean> {
    saving.value = true;

    try {
      await createAdminUpgrade(input);
      useUiStore().notify('Позиция улучшения создана.');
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
    upgradeId: string,
    input: UpdateUpgradeAdminInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await updateAdminUpgrade(upgradeId, input);
      useUiStore().notify('Позиция улучшения обновлена.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function remove(upgradeId: string): Promise<boolean> {
    saving.value = true;

    try {
      await deleteAdminUpgrade(upgradeId);
      useUiStore().notify('Позиция улучшения удалена.');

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
