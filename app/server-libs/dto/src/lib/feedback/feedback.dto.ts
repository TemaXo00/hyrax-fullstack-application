import {
  FeedbackAdminCommentField,
  FeedbackCategoryField,
  FeedbackCategoryFilterField,
  FeedbackMessageField,
  FeedbackStatusField,
  FeedbackStatusFilterField,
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
}

export class UpdateFeedbackAdminDto implements UpdateFeedbackAdminInput {
  @FeedbackStatusField()
  status?: FeedbackStatus;

  @FeedbackAdminCommentField()
  adminComment?: string | null;
}

export class FeedbackQueryDto
  extends PaginationDto
  implements FeedbackQueryInput
{
  @FeedbackCategoryFilterField()
  category?: FeedbackCategory;

  @FeedbackStatusFilterField()
  status?: FeedbackStatus;
}
