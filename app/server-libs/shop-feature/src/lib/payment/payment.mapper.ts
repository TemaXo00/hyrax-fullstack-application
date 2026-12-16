import { mapCosmetic } from '@org/pet-mappers';
import { getPaymentOfferTypeLabel } from '@org/types';

import type { PaymentOffer, PaymentPurchase } from '@org/database';
import type { PaymentOfferEntity, PaymentPurchaseEntity } from '@org/types';

type PaymentOfferRecord = PaymentOffer & {
  rewardItem: Parameters<typeof mapCosmetic>[0] | null;
};

type PaymentPurchaseRecord = PaymentPurchase & {
  rewardItem: Parameters<typeof mapCosmetic>[0] | null;
};

export function mapPaymentOffer(offer: PaymentOfferRecord): PaymentOfferEntity {
  return {
    id: offer.id,
    type: offer.type,
    typeLabel: getPaymentOfferTypeLabel(offer.type),
    name: offer.name,
    description: offer.description,
    imageId: offer.imageId,
    priceCents: offer.priceCents,
    priceCoins: offer.priceCoins,
    rewardCoins: offer.rewardCoins,
    rewardItemId: offer.rewardItemId,
    rewardItem: offer.rewardItem ? mapCosmetic(offer.rewardItem) : null,
    isActive: offer.isActive,
    sortOrder: offer.sortOrder,
    createdAt: offer.createdAt,
    updatedAt: offer.updatedAt,
  };
}

export function mapPaymentPurchase(
  purchase: PaymentPurchaseRecord,
  coinsBalance: string,
): PaymentPurchaseEntity {
  return {
    id: purchase.id,
    offerId: purchase.offerId,
    offerName: purchase.offerName,
    offerType: purchase.offerType,
    offerTypeLabel: getPaymentOfferTypeLabel(purchase.offerType),
    spentCents: purchase.spentCents,
    spentCoins: purchase.spentCoins,
    rewardCoins: purchase.rewardCoins,
    rewardItemId: purchase.rewardItemId,
    rewardItem: purchase.rewardItem ? mapCosmetic(purchase.rewardItem) : null,
    coinsBalance,
    createdAt: purchase.createdAt,
  };
}
