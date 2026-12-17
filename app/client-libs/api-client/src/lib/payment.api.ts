import { PAYMENT_ADMIN_ROUTES, PAYMENT_SHOP_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type {
  CreatePaymentOfferInput,
  PaymentOfferEntity,
  PaymentPurchaseEntity,
  UpdatePaymentOfferInput,
} from '@org/types';

export type PaymentOffer = Serialized<PaymentOfferEntity>;
export type PaymentPurchase = Serialized<PaymentPurchaseEntity>;

export async function getPaymentOffers(): Promise<PaymentOffer[]> {
  return await request<PaymentOffer[]>(`/${PAYMENT_SHOP_ROUTES.BASE}`);
}

export async function purchasePaymentOffer(
  offerId: string,
): Promise<PaymentPurchase> {
  return await request<PaymentPurchase>(
    `/${PAYMENT_SHOP_ROUTES.BASE}/${offerId}/buy`,
    { method: 'POST' },
  );
}

export async function getAdminPaymentOffers(): Promise<PaymentOffer[]> {
  return await request<PaymentOffer[]>(`/${PAYMENT_ADMIN_ROUTES.BASE}`);
}

export async function createAdminPaymentOffer(
  input: CreatePaymentOfferInput,
): Promise<PaymentOffer> {
  return await request<PaymentOffer>(`/${PAYMENT_ADMIN_ROUTES.BASE}`, {
    method: 'POST',
    body: input,
  });
}

export async function updateAdminPaymentOffer(
  offerId: string,
  input: UpdatePaymentOfferInput,
): Promise<PaymentOffer> {
  return await request<PaymentOffer>(
    `/${PAYMENT_ADMIN_ROUTES.BASE}/${offerId}`,
    { method: 'PATCH', body: input },
  );
}

export async function deleteAdminPaymentOffer(offerId: string): Promise<void> {
  await request<void>(`/${PAYMENT_ADMIN_ROUTES.BASE}/${offerId}`, {
    method: 'DELETE',
  });
}
