import type {
  PaginationInput,
  PaginationMeta,
} from '../shared/pagination.types.js';

export const FEEDBACK_CATEGORIES = ['BUG', 'IDEA', 'OTHER'] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  BUG: 'Ошибка',
  IDEA: 'Идея',
  OTHER: 'Другое',
};

export const FEEDBACK_CATEGORY_OPTIONS = FEEDBACK_CATEGORIES.map(
  (category) => FEEDBACK_CATEGORY_LABELS[category],
).join(', ');

export const getFeedbackCategoryLabel = (category: FeedbackCategory): string =>
  FEEDBACK_CATEGORY_LABELS[category];

export const FEEDBACK_STATUSES = [
  'NEW',
  'IN_PROGRESS',
  'RESOLVED',
  'REJECTED',
] as const;

export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  NEW: 'Новое',
  IN_PROGRESS: 'В работе',
  RESOLVED: 'Решено',
  REJECTED: 'Отклонено',
};

export const FEEDBACK_STATUS_OPTIONS = FEEDBACK_STATUSES.map(
  (status) => FEEDBACK_STATUS_LABELS[status],
).join(', ');

export const getFeedbackStatusLabel = (status: FeedbackStatus): string =>
  FEEDBACK_STATUS_LABELS[status];

export interface FeedbackAuthorEntity {
  id: string;
  nickname: string;
}

export interface FeedbackEntity {
  id: string;
  userId: string | null;
  user: FeedbackAuthorEntity | null;
  category: FeedbackCategory;
  categoryLabel: string;
  message: string;
  status: FeedbackStatus;
  statusLabel: string;
  adminComment: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateFeedbackInput {
  category: FeedbackCategory;
  message: string;
}

export interface UpdateFeedbackAdminInput {
  status?: FeedbackStatus;
  adminComment?: string | null;
}

export interface FeedbackQueryInput extends PaginationInput {
  category?: FeedbackCategory;
  status?: FeedbackStatus;
}

export interface PaginatedFeedbackOutput {
  pagination: PaginationMeta;
  feedback: FeedbackEntity[];
}

export interface FeedbackServiceContract {
  create(userId: string, input: CreateFeedbackInput): Promise<FeedbackEntity>;
  getFeedback(query: FeedbackQueryInput): Promise<PaginatedFeedbackOutput>;
  getFeedbackById(feedbackId: string): Promise<FeedbackEntity>;
  updateFeedback(
    feedbackId: string,
    input: UpdateFeedbackAdminInput,
  ): Promise<FeedbackEntity>;
  deleteFeedback(feedbackId: string): Promise<void>;
}
