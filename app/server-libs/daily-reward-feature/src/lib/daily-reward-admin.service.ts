import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '@org/database';
import { mapDailyReward } from '@org/pet-mappers';
import { ADMIN_LOG_ACTIONS } from '@org/types';
import { DAILY_REWARD_CONFIG } from '@org/validation-config';
import { DAILY_REWARD_MESSAGES } from '@org/validation-messages';

import type { Prisma } from '@org/database';
import type {
  CreateDailyRewardAdminInput,
  DailyRewardAdminServiceContract,
  DailyRewardEntity,
  UpdateDailyRewardAdminInput,
} from '@org/types';

@Injectable()
export class DailyRewardAdminService implements DailyRewardAdminServiceContract {
  constructor(private readonly db: DatabaseService) {}

  async getRewards(): Promise<DailyRewardEntity[]> {
    const rewards = await this.db.dailyRewardConfig.findMany({
      include: { rewardItem: true },
      orderBy: { dayNumber: 'asc' },
    });

    return rewards.map(mapDailyReward);
  }

  async createReward(
    adminId: string,
    input: CreateDailyRewardAdminInput,
  ): Promise<DailyRewardEntity> {
    this.validateDayNumber(input.dayNumber);

    const existing = await this.db.dailyRewardConfig.findUnique({
      where: { dayNumber: input.dayNumber },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(DAILY_REWARD_MESSAGES.ALREADY_CONFIGURED);
    }

    if (input.rewardItemId) {
      await this.assertRewardItem(input.rewardItemId);
    }

    const reward = await this.db.dailyRewardConfig.create({
      data: {
        dayNumber: input.dayNumber,
        rewardCoins: input.rewardCoins,
        rewardItemId: input.rewardItemId || null,
      },
      include: { rewardItem: true },
    });

    await this.log(adminId, input.dayNumber);

    return mapDailyReward(reward);
  }

  async updateReward(
    adminId: string,
    dayNumber: number,
    input: UpdateDailyRewardAdminInput,
  ): Promise<DailyRewardEntity> {
    this.validateDayNumber(dayNumber);

    const reward = await this.db.dailyRewardConfig.findUnique({
      where: { dayNumber },
      select: { id: true },
    });

    if (!reward) {
      throw new NotFoundException(DAILY_REWARD_MESSAGES.CONFIG_NOT_FOUND);
    }

    if (input.rewardItemId) {
      await this.assertRewardItem(input.rewardItemId);
    }

    const data: Prisma.DailyRewardConfigUncheckedUpdateInput = {};

    if (input.rewardCoins !== undefined) {
      data.rewardCoins = input.rewardCoins;
    }

    if (input.rewardItemId !== undefined) {
      data.rewardItemId = input.rewardItemId;
    }

    const updated = await this.db.dailyRewardConfig.update({
      where: { dayNumber },
      data,
      include: { rewardItem: true },
    });

    await this.log(adminId, dayNumber);

    return mapDailyReward(updated);
  }

  async deleteReward(adminId: string, dayNumber: number): Promise<void> {
    this.validateDayNumber(dayNumber);

    const reward = await this.db.dailyRewardConfig.findUnique({
      where: { dayNumber },
      select: { id: true },
    });

    if (!reward) {
      throw new NotFoundException(DAILY_REWARD_MESSAGES.CONFIG_NOT_FOUND);
    }

    await this.db.dailyRewardConfig.delete({ where: { dayNumber } });
    await this.log(adminId, dayNumber);
  }

  private async assertRewardItem(itemId: string): Promise<void> {
    const item = await this.db.cosmetic.findUnique({
      where: { id: itemId },
      select: { id: true },
    });

    if (!item) {
      throw new NotFoundException(DAILY_REWARD_MESSAGES.REWARD_ITEM_NOT_FOUND);
    }
  }

  private async log(adminId: string, dayNumber: number): Promise<void> {
    await this.db.adminLog.create({
      data: {
        adminId,
        action: ADMIN_LOG_ACTIONS.DAILY_REWARD_UPDATED,
        details: { dayNumber },
      },
    });
  }

  private validateDayNumber(dayNumber: number): void {
    if (
      !Number.isInteger(dayNumber) ||
      dayNumber < DAILY_REWARD_CONFIG.DAY_MIN ||
      dayNumber > DAILY_REWARD_CONFIG.DAY_MAX
    ) {
      throw new BadRequestException(
        `${DAILY_REWARD_MESSAGES.DAY_VALIDATION.MIN}. ${DAILY_REWARD_MESSAGES.DAY_VALIDATION.MAX}`,
      );
    }
  }
}
