import { Body, Param } from '@nestjs/common';
import {
  CreateDailyRewardAdminDto,
  DailyRewardResponseDto,
  UpdateDailyRewardAdminDto,
} from '@org/dto';
import {
  CurrentUser,
  DELETEProtectedMethod,
  GETProtectedMethod,
  HTTPController,
  PATCHProtectedMethod,
  POSTProtectedMethod,
} from '@org/http-decorators';
import { DAILY_REWARD_ADMIN_ROUTES } from '@org/types';
import { DAILY_REWARD_MESSAGES } from '@org/validation-messages';

import { DailyRewardAdminService } from './daily-reward-admin.service';

import type { AuthenticatedUser, DailyRewardEntity } from '@org/types';

@HTTPController({
  path: DAILY_REWARD_ADMIN_ROUTES.BASE,
  tag: 'Daily rewards / Admin',
})
export class DailyRewardAdminController {
  constructor(private readonly service: DailyRewardAdminService) {}

  @GETProtectedMethod({
    path: DAILY_REWARD_ADMIN_ROUTES.LIST,
    summary: 'Календарь ежедневных наград',
    operationDesc:
      'Возвращает все дни календаря ежедневных наград. Доступно только администраторам. Возвращаемый тип данных - DailyRewardEntity[].',
    responseDto: DailyRewardResponseDto,
    responseIsArray: true,
    roles: ['ADMIN'],
  })
  async getRewards(): Promise<DailyRewardEntity[]> {
    return await this.service.getRewards();
  }

  @POSTProtectedMethod({
    path: DAILY_REWARD_ADMIN_ROUTES.LIST,
    summary: 'Создание ежедневной награды',
    operationDesc:
      'Создаёт конфигурацию награды за свободный день цикла. Доступно только администраторам. Возвращаемый тип данных - DailyRewardEntity.',
    requestDto: CreateDailyRewardAdminDto,
    responseDto: DailyRewardResponseDto,
    errors: [
      {
        status: 404,
        description: 'Предмет награды не найден',
        message: DAILY_REWARD_MESSAGES.REWARD_ITEM_NOT_FOUND,
      },
      {
        status: 409,
        description: 'Награда за этот день уже настроена',
        message: DAILY_REWARD_MESSAGES.ALREADY_CONFIGURED,
      },
    ],
    roles: ['ADMIN'],
  })
  async createReward(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateDailyRewardAdminDto,
  ): Promise<DailyRewardEntity> {
    return await this.service.createReward(user.id, dto);
  }

  @PATCHProtectedMethod({
    path: DAILY_REWARD_ADMIN_ROUTES.ITEM,
    summary: 'Обновление ежедневной награды',
    operationDesc:
      'Меняет монеты и предмет награды за указанный день. Доступно только администраторам. Возвращаемый тип данных - DailyRewardEntity.',
    requestDto: UpdateDailyRewardAdminDto,
    responseDto: DailyRewardResponseDto,
    errors: [
      {
        status: 404,
        description: 'Конфигурация награды или предмет не найдены',
        message: DAILY_REWARD_MESSAGES.CONFIG_NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async updateReward(
    @CurrentUser() user: AuthenticatedUser,
    @Param('dayNumber') dayNumber: string,
    @Body() dto: UpdateDailyRewardAdminDto,
  ): Promise<DailyRewardEntity> {
    return await this.service.updateReward(user.id, Number(dayNumber), dto);
  }

  @DELETEProtectedMethod({
    path: DAILY_REWARD_ADMIN_ROUTES.ITEM,
    summary: 'Удаление ежедневной награды',
    operationDesc:
      'Удаляет конфигурацию награды за указанный день. Доступно только администраторам. Возвращаемый тип данных - void.',
    errors: [
      {
        status: 404,
        description: 'Конфигурация награды не найдена',
        message: DAILY_REWARD_MESSAGES.CONFIG_NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async deleteReward(
    @CurrentUser() user: AuthenticatedUser,
    @Param('dayNumber') dayNumber: string,
  ): Promise<void> {
    await this.service.deleteReward(user.id, Number(dayNumber));
  }
}
