<script setup lang="ts">
import { usePaymentStore } from '@org/api-client';
import { AppButton, AppCard, EmptyState } from '@org/client-ui';
import { getPaymentOfferTypeLabel, PAYMENT_OFFER_TYPES } from '@org/types';
import { storeToRefs } from 'pinia';
import { computed, onMounted } from 'vue';

import type { PaymentOfferType } from '@org/types';

const store = usePaymentStore();
const { offers, loading, busyId, activeType, visibleOffers } =
  storeToRefs(store);
const { load, purchase, setActiveType } = store;

const availableTypes = computed(() =>
  PAYMENT_OFFER_TYPES.filter((type) =>
    offers.value.some((offer) => offer.type === type),
  ),
);

function priceLabel(offer: (typeof offers.value)[number]): string {
  if (offer.priceCoins !== null) {
    return `${offer.priceCoins} монет`;
  }

  if (offer.priceCents !== null) {
    return `${(offer.priceCents / 100).toLocaleString('ru-RU')} ₽`;
  }

  return 'Бесплатно';
}

function rewardLabel(offer: (typeof offers.value)[number]): string {
  const parts: string[] = [];

  if (offer.rewardCoins > 0) {
    parts.push(`+${offer.rewardCoins} монет`);
  }

  if (offer.rewardItem) {
    parts.push(offer.rewardItem.name);
  }

  return parts.join(' · ') || 'Награда внутри';
}

onMounted(() => {
  void load();
});
</script>

<template>
  <div>
    <div class="mb-4 flex flex-wrap gap-2">
      <button
        type="button"
        class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
        :class="
          activeType === null
            ? 'border-ink/25 bg-cream text-ink'
            : 'border-ink/15 text-muted hover:bg-cream/60'
        "
        @click="setActiveType(null)"
      >
        Все
      </button>
      <button
        v-for="type in availableTypes"
        :key="type"
        type="button"
        class="rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
        :class="
          activeType === type
            ? 'border-ink/25 bg-cream text-ink'
            : 'border-ink/15 text-muted hover:bg-cream/60'
        "
        @click="setActiveType(type as PaymentOfferType)"
      >
        {{ getPaymentOfferTypeLabel(type) }}
      </button>
    </div>

    <div
      v-if="loading && offers.length === 0"
      class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
    >
      <div
        v-for="index in 3"
        :key="index"
        class="h-44 animate-pulse rounded-[24px] border border-ink/10 bg-paper/60"
      />
    </div>

    <EmptyState
      v-else-if="visibleOffers.length === 0"
      icon="bag"
      title="Пока нет предложений"
      description="Наборы монет, боксы и особые покупки появятся здесь."
    />

    <div v-else class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <AppCard
        v-for="offer in visibleOffers"
        :key="offer.id"
        tone="cream"
        class="flex h-full flex-col"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p
              class="text-[10px] font-bold uppercase tracking-[0.14em] text-muted"
            >
              {{ getPaymentOfferTypeLabel(offer.type) }}
            </p>
            <h3 class="mt-1 text-sm font-extrabold text-ink">
              {{ offer.name }}
            </h3>
          </div>
          <span
            class="shrink-0 rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-semibold text-ink/60"
          >
            {{ priceLabel(offer) }}
          </span>
        </div>

        <p
          v-if="offer.description"
          class="mt-2 line-clamp-3 text-[11px] leading-relaxed text-muted"
        >
          {{ offer.description }}
        </p>

        <div class="mt-3 flex-1">
          <div
            class="rounded-2xl border border-ink/10 bg-paper/70 px-3 py-2 text-[11px] font-semibold text-ink/70"
          >
            {{ rewardLabel(offer) }}
          </div>
        </div>

        <AppButton
          class="mt-3"
          size="sm"
          block
          :loading="busyId === offer.id"
          :disabled="busyId === offer.id"
          @click="purchase(offer.id)"
        >
          Купить
        </AppButton>
      </AppCard>
    </div>
  </div>
</template>
