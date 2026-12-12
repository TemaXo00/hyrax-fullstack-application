import { defineStore } from 'pinia';
import { ref } from 'vue';

import {
  getAdminDailyRewards,
  updateAdminDailyReward,
} from '../admin-daily-rewards.api';
import { getAdminCosmetics } from '../admin-shop.api';
import { getApiErrorMessage } from '../http';
import { useUiStore } from './ui.store';

import type { AdminDailyReward } from '../admin-daily-rewards.api';
import type { AdminCosmetic } from '../admin-shop.api';
import type { UpdateDailyRewardAdminInput } from '@org/types';

const OPTIONS_LIMIT = 100;

export const useAdminDailyRewardsStore = defineStore(
  'admin-daily-rewards',
  () => {
    const rewards = ref<AdminDailyReward[]>([]);
    const cosmetics = ref<AdminCosmetic[]>([]);
    const loading = ref(false);
    const saving = ref(false);

    async function load(): Promise<void> {
      loading.value = true;

      try {
        rewards.value = await getAdminDailyRewards();
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));
      } finally {
        loading.value = false;
      }
    }

    async function loadCosmetics(): Promise<void> {
      try {
        const result = await getAdminCosmetics({
          page: 1,
          limit: OPTIONS_LIMIT,
        });

        cosmetics.value = result.cosmetics;
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));
      }
    }

    async function update(
      dayNumber: number,
      input: UpdateDailyRewardAdminInput,
    ): Promise<boolean> {
      saving.value = true;

      try {
        await updateAdminDailyReward(dayNumber, input);
        useUiStore().notify('Награда за день обновлена.');
        await load();

        return true;
      } catch (error) {
        useUiStore().fail(getApiErrorMessage(error));

        return false;
      } finally {
        saving.value = false;
      }
    }

    function reset(): void {
      rewards.value = [];
      cosmetics.value = [];
    }

    return {
      rewards,
      cosmetics,
      loading,
      saving,
      load,
      loadCosmetics,
      update,
      reset,
    };
  },
);
