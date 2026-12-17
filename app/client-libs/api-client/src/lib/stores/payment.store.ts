import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

import { getApiErrorMessage } from '../http';
import { getPaymentOffers, purchasePaymentOffer } from '../payment.api';
import { useUiStore } from './ui.store';

import type { PaymentOffer, PaymentPurchase } from '../payment.api';
import type { PaymentOfferType } from '@org/types';

export const usePaymentStore = defineStore('payment', () => {
  const offers = ref<PaymentOffer[]>([]);
  const loading = ref(false);
  const busyId = ref<string | null>(null);
  const activeType = ref<PaymentOfferType | null>(null);

  const types = computed(() => {
    const unique = new Set(offers.value.map((offer) => offer.type));

    return [...unique];
  });

  const visibleOffers = computed(() =>
    activeType.value
      ? offers.value.filter((offer) => offer.type === activeType.value)
      : offers.value,
  );

  async function load(): Promise<void> {
    loading.value = true;

    try {
      offers.value = await getPaymentOffers();
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));
    } finally {
      loading.value = false;
    }
  }

  async function purchase(offerId: string): Promise<PaymentPurchase | null> {
    busyId.value = offerId;

    try {
      const purchaseResult = await purchasePaymentOffer(offerId);

      useUiStore().notify(
        `Покупка «${purchaseResult.offerName}» оформлена: +${purchaseResult.rewardCoins} монет.`,
      );

      return purchaseResult;
    } catch (error) {
      useUiStore().fail(getApiErrorMessage(error));

      return null;
    } finally {
      busyId.value = null;
    }
  }

  function setActiveType(type: PaymentOfferType | null): void {
    activeType.value = type;
  }

  function reset(): void {
    offers.value = [];
    activeType.value = null;
  }

  return {
    offers,
    loading,
    busyId,
    activeType,
    types,
    visibleOffers,
    load,
    purchase,
    setActiveType,
    reset,
  };
});
