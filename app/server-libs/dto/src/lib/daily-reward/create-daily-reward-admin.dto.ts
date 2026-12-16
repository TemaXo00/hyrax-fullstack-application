import {
  DailyRewardCoins,
  DailyRewardDayNumber,
  DailyRewardItemId,
} from '../decorators/daily-reward/daily-reward.decorators';

import type { CreateDailyRewardAdminInput } from '@org/types';

export class CreateDailyRewardAdminDto implements CreateDailyRewardAdminInput {
  @DailyRewardDayNumber()
  dayNumber: number;

  @DailyRewardCoins(true)
  rewardCoins: number;

  @DailyRewardItemId()
  rewardItemId?: string | null;
}
