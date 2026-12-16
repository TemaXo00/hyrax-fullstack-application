import {
  FeedbackAdminCommentField,
  FeedbackAssignedAdminField,
  FeedbackAssignedAdminFilterField,
  FeedbackCategoryField,
  FeedbackCategoryFilterField,
  FeedbackContactField,
  FeedbackMessageField,
  FeedbackStatusField,
  FeedbackStatusFilterField,
  FeedbackUnassignedFilterField,
} from '../decorators/feedback/feedback.decorators';
import { PaginationDto } from '../shared/pagination.dto';

import type {
  CreateFeedbackInput,
  FeedbackCategory,
  FeedbackQueryInput,
  FeedbackStatus,
  UpdateFeedbackAdminInput,
} from '@org/types';

export class CreateFeedbackDto implements CreateFeedbackInput {
  @FeedbackCategoryField()
  category: FeedbackCategory;

  @FeedbackMessageField()
  message: string;

  @FeedbackContactField()
  contact?: string | null;
}

export class UpdateFeedbackAdminDto implements UpdateFeedbackAdminInput {
  @FeedbackStatusField()
  status?: FeedbackStatus;

  @FeedbackAdminCommentField()
  adminComment?: string | null;

  @FeedbackAssignedAdminField()
  assignedAdminId?: string | null;
}

export class FeedbackQueryDto
  extends PaginationDto
  implements FeedbackQueryInput
{
  @FeedbackCategoryFilterField()
  category?: FeedbackCategory;

  @FeedbackStatusFilterField()
  status?: FeedbackStatus;

  @FeedbackAssignedAdminFilterField()
  assignedAdminId?: string;

  @FeedbackUnassignedFilterField()
  unassigned?: boolean;
}
