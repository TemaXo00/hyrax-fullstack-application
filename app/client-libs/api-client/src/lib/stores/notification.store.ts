import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { getApiErrorMessage } from '../http';
import {
  deleteNotification,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '../notification.api';
import { useUiStore } from './ui.store';

import type { NotificationView } from '../notification.api';
import type { PaginationMeta } from '@org/types';

const PAGE_LIMIT = 20;

export const useNotificationStore = defineStore('notification', () => {
  const items = ref<NotificationView[]>([]);
  const pagination = ref<PaginationMeta | null>(null);
  const unreadCount = ref(0);
  const page = ref(1);
  const unreadOnly = ref(false);
  const loading = ref(false);
  const saving = ref(false);

  const hasUnread = computed(() => unreadCount.value > 0);

  async function load(): Promise<void> {
    loading.value = true;

    try {
      const result = await getNotifications({
        page: page.value,
        limit: PAGE_LIMIT,
        ...(unreadOnly.value ? { unreadOnly: true } : {}),
      });

      items.value = result.notifications;
      pagination.value = result.pagination;
      unreadCount.value = result.unreadCount;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function refreshCount(): Promise<void> {
    try {
      unreadCount.value = await getUnreadNotificationCount();
    } catch {
      // Счётчик не критичен для работы приложения.
    }
  }

  async function markRead(id: string): Promise<boolean> {
    saving.value = true;

    try {
      await markNotificationRead(id);
      items.value = items.value.map((item) =>
        item.id === id ? { ...item, isRead: true } : item,
      );
      unreadCount.value = Math.max(0, unreadCount.value - 1);

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function markAllRead(): Promise<boolean> {
    saving.value = true;

    try {
      await markAllNotificationsRead();
      items.value = items.value.map((item) => ({ ...item, isRead: true }));
      unreadCount.value = 0;
      useUiStore().notify('Все уведомления прочитаны.');

      return true;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return false;
    } finally {
      saving.value = false;
    }
  }

  async function remove(id: string): Promise<boolean> {
    saving.value = true;

    try {
      const target = items.value.find((item) => item.id === id);

      await deleteNotification(id);
      items.value = items.value.filter((item) => item.id !== id);

      if (target && !target.isRead) {
        unreadCount.value = Math.max(0, unreadCount.value - 1);
      }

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

  function setUnreadOnly(value: boolean): void {
    unreadOnly.value = value;
    page.value = 1;
    void load();
  }

  function reset(): void {
    items.value = [];
    pagination.value = null;
    unreadCount.value = 0;
    page.value = 1;
    unreadOnly.value = false;
  }

  return {
    items,
    pagination,
    unreadCount,
    page,
    unreadOnly,
    loading,
    saving,
    hasUnread,
    load,
    refreshCount,
    markRead,
    markAllRead,
    remove,
    setPage,
    setUnreadOnly,
    reset,
  };
});
