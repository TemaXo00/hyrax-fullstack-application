import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '@org/database';
import { NotificationService } from '@org/notification-feature';
import { buildPaginationMeta, normalizePagination } from '@org/pet-utils';
import {
  ADMIN_LOG_ACTIONS,
  getFeedbackCategoryLabel,
  getFeedbackStatusLabel,
  isFeedbackClosed,
} from '@org/types';
import { FEEDBACK_MESSAGES } from '@org/validation-messages';

import type { Feedback, Prisma, User } from '@org/database';
import type {
  CreateFeedbackInput,
  FeedbackEntity,
  FeedbackQueryInput,
  FeedbackServiceContract,
  PaginatedFeedbackOutput,
  UpdateFeedbackAdminInput,
} from '@org/types';

type FeedbackWithUsers = Feedback & {
  user: Pick<User, 'id' | 'nickname'> | null;
  assignedAdmin: Pick<User, 'id' | 'nickname'> | null;
};

const USER_SELECT = {
  user: { select: { id: true, nickname: true } },
  assignedAdmin: { select: { id: true, nickname: true } },
} satisfies Prisma.FeedbackInclude;

@Injectable()
export class FeedbackService implements FeedbackServiceContract {
  constructor(
    private readonly db: DatabaseService,
    private readonly notifications: NotificationService,
  ) {}

  async create(
    userId: string,
    input: CreateFeedbackInput,
  ): Promise<FeedbackEntity> {
    const feedback = await this.db.feedback.create({
      data: {
        userId,
        category: input.category,
        message: input.message.trim(),
        contact: input.contact?.trim() || null,
      },
      include: USER_SELECT,
    });

    return this.toEntity(feedback);
  }

  async getMyFeedback(
    userId: string,
    query: FeedbackQueryInput,
  ): Promise<PaginatedFeedbackOutput> {
    return await this.getPaginated(query, { userId });
  }

  async getFeedback(
    query: FeedbackQueryInput,
  ): Promise<PaginatedFeedbackOutput> {
    return await this.getPaginated(query, {});
  }

  async getFeedbackById(feedbackId: string): Promise<FeedbackEntity> {
    return this.toEntity(await this.findFeedback(feedbackId));
  }

  async updateFeedback(
    feedbackId: string,
    adminId: string,
    input: UpdateFeedbackAdminInput,
  ): Promise<FeedbackEntity> {
    const feedback = await this.findFeedback(feedbackId);

    if (isFeedbackClosed(feedback.status)) {
      throw new BadRequestException(FEEDBACK_MESSAGES.CLOSED);
    }

    if (feedback.assignedAdminId && feedback.assignedAdminId !== adminId) {
      throw new ForbiddenException(FEEDBACK_MESSAGES.ASSIGNED_TO_OTHER);
    }

    if (input.assignedAdminId) {
      await this.assertAssignableAdmin(input.assignedAdminId);
    }

    const data: Prisma.FeedbackUpdateInput = {};

    if (input.status !== undefined) {
      data.status = input.status;
    }

    if (input.adminComment !== undefined) {
      data.adminComment = input.adminComment;
    }

    if (input.assignedAdminId !== undefined) {
      data.assignedAdmin = input.assignedAdminId
        ? { connect: { id: input.assignedAdminId } }
        : { disconnect: true };
    }

    const updated = await this.db.feedback.update({
      where: { id: feedbackId },
      data,
      include: USER_SELECT,
    });

    await Promise.all([
      this.notifyChanges(feedback, updated, input),
      this.logUpdate(adminId, updated, input),
    ]);

    return this.toEntity(updated);
  }

  async deleteFeedback(feedbackId: string): Promise<void> {
    await this.findFeedback(feedbackId);
    await this.db.feedback.delete({ where: { id: feedbackId } });
  }

  private async getPaginated(
    query: FeedbackQueryInput,
    scope: Prisma.FeedbackWhereInput,
  ): Promise<PaginatedFeedbackOutput> {
    const normalized = normalizePagination(query);
    const where: Prisma.FeedbackWhereInput = {
      ...scope,
      ...(query.category ? { category: query.category } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.unassigned ? { assignedAdminId: null } : {}),
      ...(query.assignedAdminId
        ? { assignedAdminId: query.assignedAdminId }
        : {}),
      ...(normalized.search
        ? {
            OR: [
              {
                message: {
                  contains: normalized.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                contact: {
                  contains: normalized.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                user: {
                  is: {
                    nickname: {
                      contains: normalized.search,
                      mode: 'insensitive' as const,
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, feedback] = await Promise.all([
      this.db.feedback.count({ where }),
      this.db.feedback.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: normalized.skip,
        take: normalized.limit,
        include: USER_SELECT,
      }),
    ]);

    return {
      pagination: buildPaginationMeta(normalized, total),
      feedback: feedback.map((entry) => this.toEntity(entry)),
    };
  }

  private async assertAssignableAdmin(adminId: string): Promise<void> {
    const admin = await this.db.user.findUnique({
      where: { id: adminId },
      select: { id: true, role: true },
    });

    if (!admin || admin.role !== 'ADMIN') {
      throw new NotFoundException(FEEDBACK_MESSAGES.ASSIGNEE_NOT_FOUND);
    }
  }

  private async notifyChanges(
    before: FeedbackWithUsers,
    after: FeedbackWithUsers,
    input: UpdateFeedbackAdminInput,
  ): Promise<void> {
    const statusChanged = before.status !== after.status;
    const commentChanged =
      before.adminComment !== after.adminComment &&
      input.adminComment !== undefined;
    const assignmentChanged =
      before.assignedAdminId !== after.assignedAdminId &&
      input.assignedAdminId !== undefined;

    if (after.userId && (statusChanged || commentChanged)) {
      const comment = after.adminComment
        ? ` Комментарий: ${after.adminComment}`
        : '';

      await this.notifications.create(after.userId, {
        type: 'FEEDBACK',
        title: 'Обращение обработано',
        message: `Статус обращения: ${getFeedbackStatusLabel(after.status)}.${comment}`,
        link: '/feedback',
      });
    }

    if (
      assignmentChanged &&
      after.assignedAdminId &&
      after.assignedAdminId !== before.assignedAdminId
    ) {
      await this.notifications.create(after.assignedAdminId, {
        type: 'FEEDBACK',
        title: 'Новое обращение назначено на вас',
        message: `Обращение от ${after.user?.nickname ?? 'гостя'}: ${after.message.slice(0, 120)}`,
        link: '/admin/feedback',
      });
    }
  }

  private async logUpdate(
    adminId: string,
    after: FeedbackWithUsers,
    input: UpdateFeedbackAdminInput,
  ): Promise<void> {
    const details: Prisma.InputJsonObject = {
      feedbackId: after.id,
      status: after.status,
      ...(input.adminComment !== undefined
        ? { hasComment: Boolean(after.adminComment) }
        : {}),
      ...(input.assignedAdminId !== undefined
        ? { assignedAdminId: after.assignedAdminId }
        : {}),
    };

    await this.db.adminLog.create({
      data: {
        adminId,
        action: ADMIN_LOG_ACTIONS.FEEDBACK_UPDATED,
        targetUserId: after.userId,
        details,
      },
    });
  }

  private async findFeedback(feedbackId: string): Promise<FeedbackWithUsers> {
    const feedback = await this.db.feedback.findUnique({
      where: { id: feedbackId },
      include: USER_SELECT,
    });

    if (!feedback) {
      throw new NotFoundException(FEEDBACK_MESSAGES.NOT_FOUND);
    }

    return feedback;
  }

  private toEntity(feedback: FeedbackWithUsers): FeedbackEntity {
    return {
      id: feedback.id,
      userId: feedback.userId,
      user: feedback.user
        ? { id: feedback.user.id, nickname: feedback.user.nickname }
        : null,
      contact: feedback.contact,
      category: feedback.category,
      categoryLabel: getFeedbackCategoryLabel(feedback.category),
      message: feedback.message,
      status: feedback.status,
      statusLabel: getFeedbackStatusLabel(feedback.status),
      assignedAdminId: feedback.assignedAdminId,
      assignedAdmin: feedback.assignedAdmin
        ? {
            id: feedback.assignedAdmin.id,
            nickname: feedback.assignedAdmin.nickname,
          }
        : null,
      adminComment: feedback.adminComment,
      createdAt: feedback.createdAt,
      updatedAt: feedback.updatedAt,
    };
  }
}
