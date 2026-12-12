import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  getAdminPets,
  updateAdminPet,
  updateAdminPetStatistics,
} from '../admin-pets.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminPet } from '../admin-pets.api';
import type {
  PaginationMeta,
  PetAdminFilterInput,
  UpdatePetAdminInput,
  UpdatePlayerStatisticAdminInput,
} from '@org/types';

const PAGE_LIMIT = 10;

export const useAdminPetsStore = defineStore('admin-pets', () => {
  const items = ref<AdminPet[]>([]);
  const pagination = ref<PaginationMeta | null>(null);
  const page = ref(1);
  const search = ref('');
  const minLevel = ref<number | null>(null);
  const maxLevel = ref<number | null>(null);
  const loading = ref(false);
  const saving = ref(false);

  function buildQuery(): PetAdminFilterInput {
    const normalized = search.value.trim();

    return {
      page: page.value,
      limit: PAGE_LIMIT,
      ...(normalized.length >= 3 ? { search: normalized } : {}),
      ...(minLevel.value !== null ? { minLevel: minLevel.value } : {}),
      ...(maxLevel.value !== null ? { maxLevel: maxLevel.value } : {}),
    };
  }

  async function load(): Promise<void> {
    loading.value = true;

    try {
      const result = await getAdminPets(buildQuery());

      items.value = result.pets;
      pagination.value = result.pagination;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function updatePet(
    petId: string,
    input: UpdatePetAdminInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await updateAdminPet(petId, input);
      useUiStore().notify('Питомец обновлён.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function updateStatistics(
    petId: string,
    input: UpdatePlayerStatisticAdminInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await updateAdminPetStatistics(petId, input);
      useUiStore().notify('Статистика владельца обновлена.');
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

  function setMinLevel(value: number | null): void {
    minLevel.value = value;
    page.value = 1;
    void load();
  }

  function setMaxLevel(value: number | null): void {
    maxLevel.value = value;
    page.value = 1;
    void load();
  }

  function setFilters(input: {
    search: string;
    minLevel: number | null;
    maxLevel: number | null;
  }): void {
    search.value = input.search;
    minLevel.value = input.minLevel;
    maxLevel.value = input.maxLevel;
    page.value = 1;
    void load();
  }

  function reset(): void {
    items.value = [];
    pagination.value = null;
    page.value = 1;
    search.value = '';
    minLevel.value = null;
    maxLevel.value = null;
  }

  return {
    items,
    pagination,
    page,
    search,
    minLevel,
    maxLevel,
    loading,
    saving,
    load,
    updatePet,
    updateStatistics,
    setPage,
    setSearch,
    setMinLevel,
    setMaxLevel,
    setFilters,
    reset,
  };
});
