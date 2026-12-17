import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  deleteAdminFeedback,
  getAdminFeedback,
  updateAdminFeedback,
} from '../feedback.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminFeedbackQuery, FeedbackView } from '../feedback.api';
import type {
  FeedbackCategory,
  FeedbackStatus,
  PaginationMeta,
  UpdateFeedbackAdminInput,
} from '@org/types';

const PAGE_LIMIT = 10;

export const useAdminFeedbackStore = defineStore('admin-feedback', () => {
  const items = ref<FeedbackView[]>([]);
  const pagination = ref<PaginationMeta | null>(null);
  const page = ref(1);
  const search = ref('');
  const category = ref<FeedbackCategory | null>(null);
  const status = ref<FeedbackStatus | null>(null);
  const loading = ref(false);
  const saving = ref(false);

  function buildQuery(): AdminFeedbackQuery {
    const normalized = search.value.trim();

    return {
      page: page.value,
      limit: PAGE_LIMIT,
      ...(normalized.length >= 3 ? { search: normalized } : {}),
      ...(category.value ? { category: category.value } : {}),
      ...(status.value ? { status: status.value } : {}),
    };
  }

  async function load(): Promise<void> {
    loading.value = true;

    try {
      const result = await getAdminFeedback(buildQuery());

      items.value = result.feedback;
      pagination.value = result.pagination;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function update(
    feedbackId: string,
    input: UpdateFeedbackAdminInput,
  ): Promise<boolean> {
    saving.value = true;

    try {
      await updateAdminFeedback(feedbackId, input);
      useUiStore().notify('Обращение обновлено.');
      await load();

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function remove(feedbackId: string): Promise<boolean> {
    saving.value = true;

    try {
      await deleteAdminFeedback(feedbackId);
      useUiStore().notify('Обращение удалено.');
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

  function setCategory(value: FeedbackCategory | null): void {
    category.value = value;
    page.value = 1;
    void load();
  }

  function setStatus(value: FeedbackStatus | null): void {
    status.value = value;
    page.value = 1;
    void load();
  }

  function reset(): void {
    items.value = [];
    pagination.value = null;
    page.value = 1;
    search.value = '';
    category.value = null;
    status.value = null;
  }

  return {
    items,
    pagination,
    page,
    search,
    category,
    status,
    loading,
    saving,
    load,
    update,
    remove,
    setPage,
    setSearch,
    setCategory,
    setStatus,
    reset,
  };
});
