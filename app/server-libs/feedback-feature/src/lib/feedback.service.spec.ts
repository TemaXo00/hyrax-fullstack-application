import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { FEEDBACK_MESSAGES } from '@org/validation-messages';

import { FeedbackService } from './feedback.service';

import type { DatabaseService } from '@org/database';

const NOW = new Date('2026-12-14T10:00:00.000Z');
const FEEDBACK_ID = 'feedback-1';
const USER_ID = 'user-1';
const ADMIN_ID = 'admin-1';

interface FeedbackRecord {
  id: string;
  userId: string | null;
  assignedAdminId: string | null;
  category: 'BUG' | 'IDEA' | 'OTHER';
  message: string;
  contact: string | null;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';
  adminComment: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: { id: string; nickname: string } | null;
  assignedAdmin: { id: string; nickname: string } | null;
}

function buildFeedback(
  overrides: Partial<FeedbackRecord> = {},
): FeedbackRecord {
  return {
    id: FEEDBACK_ID,
    userId: USER_ID,
    assignedAdminId: null,
    category: 'IDEA',
    message: 'Хочется больше фонов',
    contact: null,
    status: 'NEW',
    adminComment: null,
    createdAt: NOW,
    updatedAt: NOW,
    user: { id: USER_ID, nickname: 'joe_doe' },
    assignedAdmin: null,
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
    user: { findUnique: jest.Mock };
    adminLog: { create: jest.Mock };
  };
  notifications: { create: jest.Mock };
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
    user: { findUnique: jest.fn() },
    adminLog: { create: jest.fn() },
  };
  const notifications = { create: jest.fn() };
  const service = new FeedbackService(
    db as unknown as DatabaseService,
    notifications as never,
  );

  return { service, db, notifications };
}

describe('FeedbackService', () => {
  it('creates feedback for the current user with an optional contact', async () => {
    const { service, db } = setup();

    db.feedback.create.mockResolvedValue(
      buildFeedback({ contact: 'user@example.com' }),
    );

    const result = await service.create(USER_ID, {
      category: 'IDEA',
      message: '  Хочется больше фонов  ',
      contact: '  user@example.com  ',
    });

    expect(db.feedback.create).toHaveBeenCalledWith({
      data: {
        userId: USER_ID,
        category: 'IDEA',
        message: 'Хочется больше фонов',
        contact: 'user@example.com',
      },
      include: {
        user: { select: { id: true, nickname: true } },
        assignedAdmin: { select: { id: true, nickname: true } },
      },
    });
    expect(result).toMatchObject({
      id: FEEDBACK_ID,
      categoryLabel: 'Идея',
      statusLabel: 'Новое',
      user: { id: USER_ID, nickname: 'joe_doe' },
    });
  });

  it('stores null when the contact is empty', async () => {
    const { service, db } = setup();

    db.feedback.create.mockResolvedValue(buildFeedback());

    await service.create(USER_ID, {
      category: 'IDEA',
      message: 'Идея',
      contact: '   ',
    });

    expect(db.feedback.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ contact: null }),
      }),
    );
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
          { contact: { contains: 'фон', mode: 'insensitive' } },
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
      include: {
        user: { select: { id: true, nickname: true } },
        assignedAdmin: { select: { id: true, nickname: true } },
      },
    });
    expect(result.pagination).toMatchObject({
      page: 2,
      limit: 5,
      total: 1,
      totalPages: 1,
    });
    expect(result.feedback[0].statusLabel).toBe('Решено');
  });

  it('scopes personal feedback to the current user', async () => {
    const { service, db } = setup();

    db.feedback.count.mockResolvedValue(0);
    db.feedback.findMany.mockResolvedValue([]);

    await service.getMyFeedback(USER_ID, { page: 1, limit: 10 });

    expect(db.feedback.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ userId: USER_ID }),
      }),
    );
  });

  it('filters by assignment', async () => {
    const { service, db } = setup();

    db.feedback.count.mockResolvedValue(0);
    db.feedback.findMany.mockResolvedValue([]);

    await service.getFeedback({ page: 1, limit: 10, unassigned: true });

    expect(db.feedback.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ assignedAdminId: null }),
      }),
    );
  });

  it('throws when feedback is missing', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(null);

    await expect(service.getFeedbackById(FEEDBACK_ID)).rejects.toThrow(
      new NotFoundException(FEEDBACK_MESSAGES.NOT_FOUND),
    );
  });

  it('updates status and admin comment and notifies the user', async () => {
    const { service, db, notifications } = setup();

    db.feedback.findUnique.mockResolvedValue(buildFeedback());
    db.feedback.update.mockResolvedValue(
      buildFeedback({
        status: 'IN_PROGRESS',
        adminComment: 'Взяли в работу',
      }),
    );

    const result = await service.updateFeedback(FEEDBACK_ID, ADMIN_ID, {
      status: 'IN_PROGRESS',
      adminComment: 'Взяли в работу',
    });

    expect(db.feedback.update).toHaveBeenCalledWith({
      where: { id: FEEDBACK_ID },
      data: { status: 'IN_PROGRESS', adminComment: 'Взяли в работу' },
      include: {
        user: { select: { id: true, nickname: true } },
        assignedAdmin: { select: { id: true, nickname: true } },
      },
    });
    expect(notifications.create).toHaveBeenCalledWith(
      USER_ID,
      expect.objectContaining({
        type: 'FEEDBACK',
        link: '/feedback',
      }),
    );
    expect(db.adminLog.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        adminId: ADMIN_ID,
        targetUserId: USER_ID,
        details: expect.objectContaining({ feedbackId: FEEDBACK_ID }),
      }),
    });
    expect(result.statusLabel).toBe('В работе');
  });

  it('assigns an administrator and notifies them', async () => {
    const { service, db, notifications } = setup();

    db.feedback.findUnique.mockResolvedValue(buildFeedback());
    db.user.findUnique.mockResolvedValue({ id: ADMIN_ID, role: 'ADMIN' });
    db.feedback.update.mockResolvedValue(
      buildFeedback({
        assignedAdminId: ADMIN_ID,
        assignedAdmin: { id: ADMIN_ID, nickname: 'admin' },
      }),
    );

    await service.updateFeedback(FEEDBACK_ID, ADMIN_ID, {
      assignedAdminId: ADMIN_ID,
    });

    expect(db.feedback.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { assignedAdmin: { connect: { id: ADMIN_ID } } },
      }),
    );
    expect(notifications.create).toHaveBeenCalledWith(
      ADMIN_ID,
      expect.objectContaining({
        title: 'Новое обращение назначено на вас',
      }),
    );
  });

  it('rejects an unknown assignee', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(buildFeedback());
    db.user.findUnique.mockResolvedValue(null);

    await expect(
      service.updateFeedback(FEEDBACK_ID, ADMIN_ID, {
        assignedAdminId: 'unknown',
      }),
    ).rejects.toThrow(
      new NotFoundException(FEEDBACK_MESSAGES.ASSIGNEE_NOT_FOUND),
    );
  });

  it('forbids changes to closed feedback', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(
      buildFeedback({ status: 'RESOLVED' }),
    );

    await expect(
      service.updateFeedback(FEEDBACK_ID, ADMIN_ID, { status: 'NEW' }),
    ).rejects.toThrow(new BadRequestException(FEEDBACK_MESSAGES.CLOSED));
  });

  it('forbids changes to feedback assigned to another admin', async () => {
    const { service, db } = setup();

    db.feedback.findUnique.mockResolvedValue(
      buildFeedback({
        assignedAdminId: 'admin-2',
        assignedAdmin: { id: 'admin-2', nickname: 'second' },
      }),
    );

    await expect(
      service.updateFeedback(FEEDBACK_ID, ADMIN_ID, { status: 'IN_PROGRESS' }),
    ).rejects.toThrow(
      new ForbiddenException(FEEDBACK_MESSAGES.ASSIGNED_TO_OTHER),
    );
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
