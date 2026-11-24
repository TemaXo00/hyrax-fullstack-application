import { PET_ADMIN_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type {
  PaginatedPetsAdminOutput,
  PetAdminEntity,
  PetAdminFilterInput,
  UpdatePetAdminInput,
  UpdatePlayerStatisticAdminInput,
} from '@org/types';

export type AdminPet = Serialized<PetAdminEntity>;
export type PaginatedAdminPets = Serialized<PaginatedPetsAdminOutput>;

export async function getAdminPets(
  query: PetAdminFilterInput = {},
): Promise<PaginatedAdminPets> {
  return await request<PaginatedAdminPets>(`/${PET_ADMIN_ROUTES.BASE}`, {
    method: 'QUERY',
    body: query,
  });
}

export async function getAdminPet(petId: string): Promise<AdminPet> {
  return await request<AdminPet>(`/${PET_ADMIN_ROUTES.BASE}/${petId}`);
}

export async function updateAdminPet(
  petId: string,
  input: UpdatePetAdminInput,
): Promise<AdminPet> {
  return await request<AdminPet>(`/${PET_ADMIN_ROUTES.BASE}/${petId}`, {
    method: 'PATCH',
    body: input,
  });
}

export async function updateAdminPetStatistics(
  petId: string,
  input: UpdatePlayerStatisticAdminInput,
): Promise<AdminPet> {
  return await request<AdminPet>(
    `/${PET_ADMIN_ROUTES.BASE}/${petId}/statistics`,
    {
      method: 'PATCH',
      body: input,
    },
  );
}
