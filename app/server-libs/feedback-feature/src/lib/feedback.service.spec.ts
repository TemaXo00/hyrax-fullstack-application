import { NotFoundException } from '@nestjs/common';
import { FEEDBACK_MESSAGES } from '@org/validation-messages';

import { FeedbackService } from './feedback.service';

import type { DatabaseService } from '@org/database';

const NOW = new Date('2026-12-14T10:00:00.000Z');
const FEEDBACK_ID = 'feedback-1';
const USER_ID = 'user-1';

interface FeedbackRecord {
  id: string;
  userId: string | null;
  category: 'BUG' | 'IDEA' | 'OTHER';
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';
  adminComment: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: { id: string; nickname: string } | null;
}

function buildFeedback(
  overrides: Partial<FeedbackRecord> = {},
): FeedbackRecord {
  return {
    id: FEEDBACK_ID,
    userId: USER_ID,
    category: 'IDEA',
    message: 'Хочется больше фонов',
    status: 'NEW',
    adminComment: null,
    createdAt: NOW,
    updatedAt: NOW,
    user: { id: USER_ID, nickname: 'joe_doe' },
    ...overrides,
  };
}

function setup(): {
  service: FeedbackService;
  db: {
    feedback: {
      count: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };
} {
  const db = {
    feedback: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const service = new FeedbackService(db as unknown as DatabaseService);

  return { service, db };
}

describe('FeedbackService', () => {
  it('creates feedback for the current user', async () => {
    const { service, db } = setup();

    db.feedback.create.mockResolvedValue(buildFeedback());

    const result = await service.create(USER_ID, {
      category: 'IDEA',
      message: '  Хочется больше фонов  ',
    });

    expect(db.feedback.create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        category: 'IDEA',
        message: 'Хочется больше фонов',
      },
      include: { user: { select: { id: true, nickname: true } } },
    });
    expect(result).toMatchObject({
      id: FEEDBACK_ID,
      categoryLabel: 'Идея',
      statusLabel: 'Новое',
      user: { id: USER_ID, nickname: 'joe_doe' },
    });
  });

  it('returns paginated feedback with filters and search', async () => {
    const { service, db } = setup();

    db.feedback.count.mockResolvedValue(1);
    db.feedback.findMany.mockResolvedValue([
      buildFeedback({ status: 'RESOLVED' }),
    ]);

    const result = await service.getFeedback({
      page: 2,
      limit: 5,
      status: 'RESOLVED',
      category: 'IDEA',
      search: 'фон',
    });

    expect(db.feedback.findMany).toHaveBeenCalledWith({
      where: {
        category: 'IDEA',
        status: 'RESOLVED',
        OR: [
          { message: { contains: 'фон', mode: 'insensitive' } },
          {
            user: {
              is: {
                nickname: { contains: 'фон', mode: 'insensitive' },
              },
            },
          },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: 5,
      take: 5,
      include: { user: { select: { id: true, nickname: true } } },
    });
    expect(result.pagination).toMatchObject({
      page: 2,
      limit: 5,
      total: 1,
      totalPages: 1,
    });
    expect(result.feedback[0].statusLabel).toBe('Решено');
  });

  it('throws when feedback is missing', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(null);

    await expect(service.getFeedbackById(FEEDBACK_ID)).rejects.toThrow(
      new NotFoundException(FEEDBACK_MESSAGES.NOT_FOUND),
    );
  });

  it('updates status and admin comment', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(buildFeedback());
    db.feedback.update.mockResolvedValue(
      buildFeedback({
        status: 'IN_PROGRESS',
        adminComment: 'Взяли в работу',
      }),
    );

    const result = await service.updateFeedback(FEEDBACK_ID, {
      status: 'IN_PROGRESS',
      adminComment: 'Взяли в работу',
    });

    expect(db.feedback.update).toHaveBeenCalledWith({
      where: { id: FEEDBACK_ID },
      data: { status: 'IN_PROGRESS', adminComment: 'Взяли в работу' },
      include: { user: { select: { id: true, nickname: true } } },
    });
    expect(result.statusLabel).toBe('В работе');
  });

  it('deletes feedback after checking it exists', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(buildFeedback());
    db.feedback.delete.mockResolvedValue(buildFeedback());

    await service.deleteFeedback(FEEDBACK_ID);

    expect(db.feedback.delete).toHaveBeenCalledWith({
      where: { id: FEEDBACK_ID },
    });
  });
});
