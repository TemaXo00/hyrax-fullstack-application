import { SHOP_ADMIN_ROUTES } from '@org/types';

import { request } from './http';

import type { PaginationInput, Serialized } from './types';
import type {
  CosmeticEntity,
  CreateCosmeticAdminInput,
  CreateFoodAdminInput,
  CreateUpgradeAdminInput,
  FoodEntity,
  PaginatedCosmeticsOutput,
  PaginatedFoodsOutput,
  PaginatedUpgradesAdminOutput,
  UpdateCosmeticAdminInput,
  UpdateFoodAdminInput,
  UpdateUpgradeAdminInput,
  UpgradeEntity,
} from '@org/types';

export type AdminFood = Serialized<FoodEntity>;
export type AdminCosmetic = Serialized<CosmeticEntity>;
export type AdminUpgrade = Serialized<UpgradeEntity>;
export type PaginatedAdminFoods = Serialized<PaginatedFoodsOutput>;
export type PaginatedAdminCosmetics = Serialized<PaginatedCosmeticsOutput>;
export type PaginatedAdminUpgrades = Serialized<PaginatedUpgradesAdminOutput>;

export async function getAdminFoods(
  query: PaginationInput = {},
): Promise<PaginatedAdminFoods> {
  return await request<PaginatedAdminFoods>(
    `/${SHOP_ADMIN_ROUTES.FOODS_BASE}`,
    {
      method: 'QUERY',
      body: query,
    },
  );
}

export async function getAdminFood(foodId: string): Promise<AdminFood> {
  return await request<AdminFood>(`/${SHOP_ADMIN_ROUTES.FOODS_BASE}/${foodId}`);
}

export async function createAdminFood(
  input: CreateFoodAdminInput,
): Promise<AdminFood> {
  return await request<AdminFood>(`/${SHOP_ADMIN_ROUTES.FOODS_BASE}`, {
    method: 'POST',
    body: input,
  });
}

export async function updateAdminFood(
  foodId: string,
  input: UpdateFoodAdminInput,
): Promise<AdminFood> {
  return await request<AdminFood>(
    `/${SHOP_ADMIN_ROUTES.FOODS_BASE}/${foodId}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}

export async function deleteAdminFood(foodId: string): Promise<void> {
  await request<void>(`/${SHOP_ADMIN_ROUTES.FOODS_BASE}/${foodId}`, {
    method: 'DELETE',
  });
}

export async function getAdminCosmetics(
  query: PaginationInput = {},
): Promise<PaginatedAdminCosmetics> {
  return await request<PaginatedAdminCosmetics>(
    `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}`,
    {
      method: 'QUERY',
      body: query,
    },
  );
}

export async function getAdminCosmetic(
  cosmeticId: string,
): Promise<AdminCosmetic> {
  return await request<AdminCosmetic>(
    `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}/${cosmeticId}`,
  );
}

export async function createAdminCosmetic(
  input: CreateCosmeticAdminInput,
): Promise<AdminCosmetic> {
  return await request<AdminCosmetic>(`/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}`, {
    method: 'POST',
    body: input,
  });
}

export async function updateAdminCosmetic(
  cosmeticId: string,
  input: UpdateCosmeticAdminInput,
): Promise<AdminCosmetic> {
  return await request<AdminCosmetic>(
    `/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}/${cosmeticId}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}

export async function deleteAdminCosmetic(cosmeticId: string): Promise<void> {
  await request<void>(`/${SHOP_ADMIN_ROUTES.COSMETICS_BASE}/${cosmeticId}`, {
    method: 'DELETE',
  });
}

export async function getAdminUpgrades(
  query: PaginationInput = {},
): Promise<PaginatedAdminUpgrades> {
  return await request<PaginatedAdminUpgrades>(
    `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}`,
    {
      method: 'QUERY',
      body: query,
    },
  );
}

export async function getAdminUpgrade(
  upgradeId: string,
): Promise<AdminUpgrade> {
  return await request<AdminUpgrade>(
    `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}/${upgradeId}`,
  );
}

export async function createAdminUpgrade(
  input: CreateUpgradeAdminInput,
): Promise<AdminUpgrade> {
  return await request<AdminUpgrade>(`/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}`, {
    method: 'POST',
    body: input,
  });
}

export async function updateAdminUpgrade(
  upgradeId: string,
  input: UpdateUpgradeAdminInput,
): Promise<AdminUpgrade> {
  return await request<AdminUpgrade>(
    `/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}/${upgradeId}`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}

export async function deleteAdminUpgrade(upgradeId: string): Promise<void> {
  await request<void>(`/${SHOP_ADMIN_ROUTES.UPGRADES_BASE}/${upgradeId}`, {
    method: 'DELETE',
  });
}
