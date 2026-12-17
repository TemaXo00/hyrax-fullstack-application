import type {
  CreateDailyRewardAdminInput,
  DailyRewardClaimEntity,
  DailyRewardEntity,
  DailyRewardStateEntity,
  UpdateDailyRewardAdminInput,
} from './daily-reward.types.js';

export interface DailyRewardServiceContract {
  getState(userId: string): Promise<DailyRewardStateEntity>;
  claim(userId: string): Promise<DailyRewardClaimEntity>;
}

export interface DailyRewardAdminServiceContract {
  getRewards(): Promise<DailyRewardEntity[]>;
  createReward(
    adminId: string,
    input: CreateDailyRewardAdminInput,
  ): Promise<DailyRewardEntity>;
  updateReward(
    adminId: string,
    dayNumber: number,
    input: UpdateDailyRewardAdminInput,
  ): Promise<DailyRewardEntity>;
  deleteReward(adminId: string, dayNumber: number): Promise<void>;
}
