import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '@org/database';
import { buildPaginationMeta, normalizePagination } from '@org/pet-utils';
import { getFeedbackCategoryLabel, getFeedbackStatusLabel } from '@org/types';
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

type FeedbackWithUser = Feedback & {
  user: Pick<User, 'id' | 'nickname'> | null;
};

const USER_SELECT = {
  user: { select: { id: true, nickname: true } },
} satisfies Prisma.FeedbackInclude;

@Injectable()
export class FeedbackService implements FeedbackServiceContract {
  constructor(private readonly db: DatabaseService) {}

  async create(
    userId: string,
    input: CreateFeedbackInput,
  ): Promise<FeedbackEntity> {
    const feedback = await this.db.feedback.create({
      data: {
        userId,
        category: input.category,
        message: input.message.trim(),
      },
      include: USER_SELECT,
    });

    return this.toEntity(feedback);
  }

  async getFeedback(
    query: FeedbackQueryInput,
  ): Promise<PaginatedFeedbackOutput> {
    const normalized = normalizePagination(query);
    const where: Prisma.FeedbackWhereInput = {
      ...(query.category ? { category: query.category } : {}),
      ...(query.status ? { status: query.status } : {}),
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

  async getFeedbackById(feedbackId: string): Promise<FeedbackEntity> {
    return this.toEntity(await this.findFeedback(feedbackId));
  }

  async updateFeedback(
    feedbackId: string,
    input: UpdateFeedbackAdminInput,
  ): Promise<FeedbackEntity> {
    await this.findFeedback(feedbackId);

    const data: Prisma.FeedbackUpdateInput = {};

    if (input.status !== undefined) {
      data.status = input.status;
    }

    if (input.adminComment !== undefined) {
      data.adminComment = input.adminComment;
    }

    const feedback = await this.db.feedback.update({
      where: { id: feedbackId },
      data,
      include: USER_SELECT,
    });

    return this.toEntity(feedback);
  }

  async deleteFeedback(feedbackId: string): Promise<void> {
    await this.findFeedback(feedbackId);
    await this.db.feedback.delete({ where: { id: feedbackId } });
  }

  private async findFeedback(feedbackId: string): Promise<FeedbackWithUser> {
    const feedback = await this.db.feedback.findUnique({
      where: { id: feedbackId },
      include: USER_SELECT,
    });

    if (!feedback) {
      throw new NotFoundException(FEEDBACK_MESSAGES.NOT_FOUND);
    }

    return feedback;
  }

  private toEntity(feedback: FeedbackWithUser): FeedbackEntity {
    return {
      id: feedback.id,
      userId: feedback.userId,
      user: feedback.user
        ? { id: feedback.user.id, nickname: feedback.user.nickname }
        : null,
      category: feedback.category,
      categoryLabel: getFeedbackCategoryLabel(feedback.category),
      message: feedback.message,
      status: feedback.status,
      statusLabel: getFeedbackStatusLabel(feedback.status),
      adminComment: feedback.adminComment,
      createdAt: feedback.createdAt,
      updatedAt: feedback.updatedAt,
    };
  }
}
