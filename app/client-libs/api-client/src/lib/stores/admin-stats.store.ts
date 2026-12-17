import { defineStore } from 'pinia';
import { ref } from 'vue';

import { getAdminStats } from '../admin-stats.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminStats } from '../admin-stats.api';

export const useAdminStatsStore = defineStore('admin-stats', () => {
  const stats = ref<AdminStats | null>(null);
  const loading = ref(false);

  async function load(): Promise<void> {
    loading.value = true;

    try {
      stats.value = await getAdminStats();
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  function reset(): void {
    stats.value = null;
  }

  return { stats, loading, load, reset };
});
