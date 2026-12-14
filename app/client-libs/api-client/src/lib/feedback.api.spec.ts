import { FEEDBACK_ADMIN_ROUTES, FEEDBACK_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createFeedback,
  deleteAdminFeedback,
  getAdminFeedback,
  getAdminFeedbackItem,
  updateAdminFeedback,
} from './feedback.api';
import { request } from './http';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

const feedback = {
  id: 'feedback-1',
  category: 'IDEA',
  message: 'Хочется больше фонов',
  status: 'NEW',
} as never;

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue(feedback);
});

describe('feedback api', () => {
  it('submits a feedback request', async () => {
    await createFeedback({ category: 'IDEA', message: 'Хочется больше фонов' });

    expect(mockedRequest).toHaveBeenCalledWith(`/${FEEDBACK_ROUTES.BASE}`, {
      method: 'POST',
      body: { category: 'IDEA', message: 'Хочется больше фонов' },
    });
  });

  it('queries the admin list with filters', async () => {
    await getAdminFeedback({
      page: 2,
      limit: 10,
      status: 'NEW',
      search: 'фон',
    });

    expect(mockedRequest).toHaveBeenCalledWith(
      `/${FEEDBACK_ADMIN_ROUTES.BASE}`,
      {
        method: 'QUERY',
        body: { page: 2, limit: 10, status: 'NEW', search: 'фон' },
      },
    );
  });

  it('loads, updates and deletes an admin item', async () => {
    await getAdminFeedbackItem('feedback-1');
    await updateAdminFeedback('feedback-1', {
      status: 'RESOLVED',
      adminComment: 'Готово',
    });
    await deleteAdminFeedback('feedback-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${FEEDBACK_ADMIN_ROUTES.BASE}/feedback-1`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${FEEDBACK_ADMIN_ROUTES.BASE}/feedback-1`,
      {
        method: 'PATCH',
        body: { status: 'RESOLVED', adminComment: 'Готово' },
      },
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      3,
      `/${FEEDBACK_ADMIN_ROUTES.BASE}/feedback-1`,
      { method: 'DELETE' },
    );
  });
});
