import { defineStore } from 'pinia';
import { ref } from 'vue';

import { getApiErrorMessage } from '../http';
import {
  createAdminPaymentOffer,
  deleteAdminPaymentOffer,
  getAdminPaymentOffers,
  updateAdminPaymentOffer,
} from '../payment.api';
import { useUiStore } from './ui.store';

import type { PaymentOffer } from '../payment.api';
import type {
  CreatePaymentOfferInput,
  UpdatePaymentOfferInput,
} from '@org/types';

export const useAdminPaymentStore = defineStore('admin-payment', () => {
  const items = ref<PaymentOffer[]>([]);
  const loading = ref(false);
  const saving = ref(false);

  async function load(): Promise<void> {
    loading.value = true;

    try {
      items.value = await getAdminPaymentOffers();
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function create(
    input: CreatePaymentOfferInput,
  ): Promise<PaymentOffer | null> {
    saving.value = true;

    try {
      const created = await createAdminPaymentOffer(input);

      useUiStore().notify('Платёжное предложение создано.');
      await load();

      return created;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return null;
    } finally {
      saving.value = false;
    }
  }

  async function update(
    offerId: string,
    input: UpdatePaymentOfferInput,
  ): Promise<PaymentOffer | null> {
    saving.value = true;

    try {
      const updated = await updateAdminPaymentOffer(offerId, input);

      useUiStore().notify('Платёжное предложение обновлено.');
      await load();

      return updated;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return null;
    } finally {
      saving.value = false;
    }
  }

  async function remove(offerId: string): Promise<boolean> {
    saving.value = true;

    try {
      await deleteAdminPaymentOffer(offerId);
      useUiStore().notify('Платёжное предложение удалено.');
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
    items.value = [];
  }

  return {
    items,
    loading,
    saving,
    load,
    create,
    update,
    remove,
    reset,
  };
});
