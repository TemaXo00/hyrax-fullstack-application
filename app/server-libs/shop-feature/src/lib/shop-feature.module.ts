import { Module } from '@nestjs/common';
import { DatabaseModule } from '@org/database';
import { NotificationFeatureModule } from '@org/notification-feature';
import { RedisModule } from '@org/redis';

import { PaymentShopController } from './payment/payment-shop.controller';
import { PaymentShopService } from './payment/payment-shop.service';
import { CosmeticShopController } from './shop/cosmetic-shop.controller';
import { CosmeticShopService } from './shop/cosmetic-shop.service';
import { FoodShopController } from './shop/food-shop.controller';
import { FoodShopService } from './shop/food-shop.service';
import { UpgradeShopController } from './shop/upgrade-shop.controller';
import { UpgradeShopService } from './shop/upgrade-shop.service';

@Module({
  imports: [DatabaseModule, RedisModule, NotificationFeatureModule],
  controllers: [
    FoodShopController,
    CosmeticShopController,
    UpgradeShopController,
    PaymentShopController,
  ],
  providers: [
    FoodShopService,
    CosmeticShopService,
    UpgradeShopService,
    PaymentShopService,
  ],
})
export class ShopFeatureModule {}
