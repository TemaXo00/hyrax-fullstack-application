import { AUTH_MESSAGES, FEEDBACK_MESSAGES } from '@org/validation-messages';

import { getData, getErrorMessage } from './support/api-client';
import { promoteToAdmin } from './support/database';
import { setupE2e } from './support/setup';

import type { ApiClient } from './support/api-client';

const getContext = setupE2e();

interface FeedbackItem {
  id: string;
  userId: string | null;
  user: { id: string; nickname: string } | null;
  category: 'BUG' | 'IDEA' | 'OTHER';
  categoryLabel: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';
  statusLabel: string;
  adminComment: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PaginatedFeedback {
  pagination: { total: number };
  feedback: FeedbackItem[];
}

async function createAdmin(client: ApiClient): Promise<void> {
  const user = getData(await client.register('Админ')).user;

  await promoteToAdmin(getContext().db, user.id);
}

describe('Feedback REST (e2e)', () => {
  it('принимает обращение игрока и валидирует сообщение', async () => {
    const client = getContext().client();
    const user = getData(await client.register('Игрок')).user;

    const created = await client.post<FeedbackItem>('/feedback', {
      category: 'IDEA',
      message: '  Хочется больше фонов и шляп.  ',
    });

    expect(created.status).toBe(201);
    expect(getData(created)).toMatchObject({
      userId: user.id,
      user: { id: user.id, nickname: 'Игрок' },
      category: 'IDEA',
      categoryLabel: 'Идея',
      message: 'Хочется больше фонов и шляп.',
      status: 'NEW',
      statusLabel: 'Новое',
      adminComment: null,
    });

    const tooShort = await client.post('/feedback', {
      category: 'OTHER',
      message: 'коротко',
    });

    expect(tooShort.status).toBe(400);
  });

  it('закрывает обработку обращений от игрока', async () => {
    const client = getContext().client();
    await client.register('Игрок');

    expect((await client.query('/admin/feedback', {})).status).toBe(403);
    expect((await client.get('/admin/feedback/unknown')).status).toBe(403);
    expect(
      (await client.patch('/admin/feedback/unknown', { status: 'RESOLVED' }))
        .status,
    ).toBe(403);
    expect((await client.delete('/admin/feedback/unknown')).status).toBe(403);
  });

  it('позволяет администратору фильтровать, обрабатывать и удалять обращения', async () => {
    const player = getContext().client();
    await player.register('Игрок');

    const created = getData(
      await player.post<FeedbackItem>('/feedback', {
        category: 'BUG',
        message: 'Не работает кнопка кормления.',
      }),
    );

    const admin = getContext().client();
    await createAdmin(admin);

    const list = await admin.query<PaginatedFeedback>('/admin/feedback', {
      category: 'BUG',
      status: 'NEW',
      search: 'кормления',
    });

    expect(list.status).toBe(200);
    expect(getData(list).pagination.total).toBe(1);
    expect(getData(list).feedback[0]).toMatchObject({
      id: created.id,
      user: { nickname: 'Игрок' },
      statusLabel: 'Новое',
    });

    const updated = await admin.patch<FeedbackItem>(
      `/admin/feedback/${created.id}`,
      {
        status: 'RESOLVED',
        adminComment: 'Исправлено в новом релизе.',
      },
    );

    expect(updated.status).toBe(200);
    expect(getData(updated)).toMatchObject({
      status: 'RESOLVED',
      statusLabel: 'Решено',
      adminComment: 'Исправлено в новом релизе.',
    });

    const item = await admin.get<FeedbackItem>(`/admin/feedback/${created.id}`);

    expect(item.status).toBe(200);
    expect(getData(item).status).toBe('RESOLVED');

    const removed = await admin.delete(`/admin/feedback/${created.id}`);

    expect(removed.status).toBe(200);

    const missing = await admin.get<FeedbackItem>(
      `/admin/feedback/${created.id}`,
    );

    expect(missing.status).toBe(404);
    expect(getErrorMessage(missing)).toBe(FEEDBACK_MESSAGES.NOT_FOUND);

    const denied = await player.get('/admin/feedback/unknown');

    expect(denied.status).toBe(403);
    expect(getErrorMessage(denied)).toBe(AUTH_MESSAGES.ACCESS_DENIED);
  });
});
