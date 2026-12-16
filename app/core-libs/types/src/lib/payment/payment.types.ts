import type { CosmeticEntity } from '../cosmetic/cosmetic.types.js';

export const PAYMENT_OFFER_TYPES = [
  'COIN_PACK',
  'LOOT_BOX',
  'COIN_PURCHASE',
] as const;

export type PaymentOfferType = (typeof PAYMENT_OFFER_TYPES)[number];

export const PAYMENT_OFFER_TYPE_LABELS: Record<PaymentOfferType, string> = {
  COIN_PACK: 'Монеты за валюту',
  LOOT_BOX: 'Бокс с наградами',
  COIN_PURCHASE: 'Покупка за монеты',
};

export const PAYMENT_OFFER_TYPE_OPTIONS = PAYMENT_OFFER_TYPES.map(
  (type) => PAYMENT_OFFER_TYPE_LABELS[type],
).join(', ');

export const getPaymentOfferTypeLabel = (type: PaymentOfferType): string =>
  PAYMENT_OFFER_TYPE_LABELS[type];

export const PAYMENT_CURRENCY = 'RUB';

export const PAYMENT_CURRENCY_LABEL = '₽';

export function formatPaymentPrice(offer: {
  priceCents: number | null;
  priceCoins: number | null;
}): string {
  if (offer.priceCoins !== null) {
    return `${offer.priceCoins} монет`;
  }

  if (offer.priceCents !== null) {
    return `${formatCents(offer.priceCents)} ${PAYMENT_CURRENCY_LABEL}`;
  }

  return 'Бесплатно';
}

export function formatCents(cents: number): string {
  const rubles = cents / 100;

  return Number.isInteger(rubles)
    ? String(rubles)
    : rubles.toFixed(2).replace('.', ',');
}

export interface PaymentOfferEntity {
  id: string;
  type: PaymentOfferType;
  typeLabel: string;
  name: string;
  description: string | null;
  imageId: string | null;
  priceCents: number | null;
  priceCoins: number | null;
  rewardCoins: number;
  rewardItemId: string | null;
  rewardItem: CosmeticEntity | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreatePaymentOfferInput {
  type: PaymentOfferType;
  name: string;
  description?: string | null;
  imageId?: string | null;
  priceCents?: number | null;
  priceCoins?: number | null;
  rewardCoins?: number;
  rewardItemId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export type UpdatePaymentOfferInput = Partial<CreatePaymentOfferInput>;

export interface PaymentPurchaseEntity {
  id: string;
  offerId: string | null;
  offerName: string;
  offerType: PaymentOfferType;
  offerTypeLabel: string;
  spentCents: number | null;
  spentCoins: number | null;
  rewardCoins: number;
  rewardItemId: string | null;
  rewardItem: CosmeticEntity | null;
  coinsBalance: string;
  createdAt: Date;
}

export interface PaymentOfferAdminServiceContract {
  getOffers(): Promise<PaymentOfferEntity[]>;
  createOffer(
    adminId: string,
    input: CreatePaymentOfferInput,
  ): Promise<PaymentOfferEntity>;
  updateOffer(
    adminId: string,
    offerId: string,
    input: UpdatePaymentOfferInput,
  ): Promise<PaymentOfferEntity>;
  deleteOffer(adminId: string, offerId: string): Promise<void>;
}

export interface PaymentShopServiceContract {
  getOffers(): Promise<PaymentOfferEntity[]>;
  purchase(userId: string, offerId: string): Promise<PaymentPurchaseEntity>;
}
