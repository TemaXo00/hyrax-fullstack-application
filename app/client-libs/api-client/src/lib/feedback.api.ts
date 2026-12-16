import { FEEDBACK_ADMIN_ROUTES, FEEDBACK_ROUTES } from '@org/types';

import { request } from './http';

import type { PaginationInput, Serialized } from './types';
import type {
  CreateFeedbackInput,
  FeedbackCategory,
  FeedbackEntity,
  FeedbackStatus,
  PaginatedFeedbackOutput,
  UpdateFeedbackAdminInput,
} from '@org/types';

export type FeedbackView = Serialized<FeedbackEntity>;
export type PaginatedFeedback = Serialized<PaginatedFeedbackOutput>;

export interface AdminFeedbackQuery extends PaginationInput {
  category?: FeedbackCategory;
  status?: FeedbackStatus;
  assignedAdminId?: string;
  unassigned?: boolean;
}

export async function createFeedback(
  input: CreateFeedbackInput,
): Promise<FeedbackView> {
  return await request<FeedbackView>(`/${FEEDBACK_ROUTES.BASE}`, {
    method: 'POST',
    body: input,
  });
}

export async function getMyFeedback(
  query: AdminFeedbackQuery = {},
): Promise<PaginatedFeedback> {
  return await request<PaginatedFeedback>(
    `/${FEEDBACK_ROUTES.BASE}/${FEEDBACK_ROUTES.MY}`,
    { method: 'QUERY', body: query },
  );
}

export async function getAdminFeedback(
  query: AdminFeedbackQuery = {},
): Promise<PaginatedFeedback> {
  return await request<PaginatedFeedback>(`/${FEEDBACK_ADMIN_ROUTES.BASE}`, {
    method: 'QUERY',
    body: query,
  });
}

export async function getAdminFeedbackItem(
  feedbackId: string,
): Promise<FeedbackView> {
  return await request<FeedbackView>(
    `/${FEEDBACK_ADMIN_ROUTES.BASE}/${feedbackId}`,
  );
}

export async function updateAdminFeedback(
  feedbackId: string,
  input: UpdateFeedbackAdminInput,
): Promise<FeedbackView> {
  return await request<FeedbackView>(
    `/${FEEDBACK_ADMIN_ROUTES.BASE}/${feedbackId}`,
    { method: 'PATCH', body: input },
  );
}

export async function deleteAdminFeedback(feedbackId: string): Promise<void> {
  await request<void>(`/${FEEDBACK_ADMIN_ROUTES.BASE}/${feedbackId}`, {
    method: 'DELETE',
  });
}
