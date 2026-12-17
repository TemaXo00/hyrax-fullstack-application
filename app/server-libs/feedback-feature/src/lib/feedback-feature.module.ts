import { Module } from '@nestjs/common';
import { DatabaseModule } from '@org/database';
import { NotificationFeatureModule } from '@org/notification-feature';

import { FeedbackAdminController } from './feedback-admin.controller';
import { FeedbackController } from './feedback.controller';
import { FeedbackService } from './feedback.service';

@Module({
  imports: [DatabaseModule, NotificationFeatureModule],
  controllers: [FeedbackController, FeedbackAdminController],
  providers: [FeedbackService],
  exports: [FeedbackService],
})
export class FeedbackFeatureModule {}
