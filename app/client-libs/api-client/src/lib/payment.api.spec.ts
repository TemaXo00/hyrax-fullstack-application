import { PAYMENT_ADMIN_ROUTES, PAYMENT_SHOP_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { request } from './http';
import {
  createAdminPaymentOffer,
  deleteAdminPaymentOffer,
  getAdminPaymentOffers,
  getPaymentOffers,
  purchasePaymentOffer,
  updateAdminPaymentOffer,
} from './payment.api';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue({} as never);
});

describe('payment api', () => {
  it('loads offers and purchases one', async () => {
    await getPaymentOffers();
    await purchasePaymentOffer('offer-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${PAYMENT_SHOP_ROUTES.BASE}`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${PAYMENT_SHOP_ROUTES.BASE}/offer-1/buy`,
      { method: 'POST' },
    );
  });

  it('manages admin offers', async () => {
    await getAdminPaymentOffers();
    await createAdminPaymentOffer({
      type: 'COIN_PACK',
      name: 'Набор',
      priceCents: 300,
      rewardCoins: 500,
    });
    await updateAdminPaymentOffer('offer-1', { name: 'Новый набор' });
    await deleteAdminPaymentOffer('offer-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${PAYMENT_ADMIN_ROUTES.BASE}`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${PAYMENT_ADMIN_ROUTES.BASE}`,
      {
        method: 'POST',
        body: {
          type: 'COIN_PACK',
          name: 'Набор',
          priceCents: 300,
          rewardCoins: 500,
        },
      },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${PAYMENT_ADMIN_ROUTES.BASE}/offer-1`,
      { method: 'PATCH', body: { name: 'Новый набор' } },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      4,
      `/${PAYMENT_ADMIN_ROUTES.BASE}/offer-1`,
      { method: 'DELETE' },
    );
  });
});
