import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getAdminPets,
  updateAdminPet,
  updateAdminPetStatistics,
} from '../admin-pets.api';
import { useAdminPetsStore } from './admin-pets.store';
import { useUiStore } from './ui.store';

vi.mock('../admin-pets.api', () => ({
  getAdminPets: vi.fn(),
  updateAdminPet: vi.fn(),
  updateAdminPetStatistics: vi.fn(),
}));

const mockedPets = vi.mocked(getAdminPets);
const mockedUpdatePet = vi.mocked(updateAdminPet);
const mockedUpdateStatistics = vi.mocked(updateAdminPetStatistics);

const pagination = {
  page: 1,
  limit: 10,
  total: 1,
  totalPages: 1,
  hasNext: false,
  hasPrev: false,
};

const pet = {
  id: 'pet-1',
  name: 'Авава',
  level: 4,
  xp: 60,
  xpToNextLevel: 250,
  hunger: 80,
  mood: 90,
  moodStatus: 'HAPPY',
  moodStatusLabel: 'Счастлив',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  owner: {
    id: 'user-1',
    nickname: 'Alina',
    role: 'PLAYER',
    roleLabel: 'Игрок',
    isBlocked: false,
  },
  statistics: {
    id: 'stat-1',
    coins: '120',
    totalCoinsEarned: '400',
    totalClicks: '40',
    totalFeeds: '5',
    streak: 3,
    clickPower: 2,
    autoIncome: 1,
    lastSyncAt: '2026-01-01T00:00:00.000Z',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
} as never;

beforeEach(() => {
  setActivePinia(createPinia());
  vi.clearAllMocks();
  mockedPets.mockResolvedValue({ pets: [pet], pagination } as never);
});

describe('admin pets store', () => {
  it('loads pets with level filters', async () => {
    const store = useAdminPetsStore();

    store.search = 'ава';
    store.minLevel = 2;
    store.maxLevel = 8;

    await store.load();

    expect(mockedPets).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
      search: 'ава',
      minLevel: 2,
      maxLevel: 8,
    });
    expect(store.items).toEqual([pet]);
    expect(store.pagination).toEqual(pagination);
  });

  it('applies filters atomically and resets the page', async () => {
    const store = useAdminPetsStore();

    store.page = 3;

    store.setFilters({ search: ' ава ', minLevel: 1, maxLevel: 5 });

    expect(store.page).toBe(1);
    expect(store.search).toBe(' ава ');
    expect(mockedPets).toHaveBeenLastCalledWith({
      page: 1,
      limit: 10,
      search: 'ава',
      minLevel: 1,
      maxLevel: 5,
    });
  });

  it('updates a pet and its statistics', async () => {
    const store = useAdminPetsStore();

    await store.updatePet('pet-1', { level: 5 });
    await store.updateStatistics('pet-1', { coins: 500 });

    expect(mockedUpdatePet).toHaveBeenCalledWith('pet-1', { level: 5 });
    expect(mockedUpdateStatistics).toHaveBeenCalledWith('pet-1', {
      coins: 500,
    });
    expect(useUiStore().alerts.at(-1)?.message).toContain('Статистика');
  });

  it('reports failures and resets state', async () => {
    const store = useAdminPetsStore();
    const fail = vi.spyOn(useUiStore(), 'fail');

    store.search = 'кот';
    store.minLevel = 2;
    store.maxLevel = 9;

    store.reset();

    expect(store.items).toEqual([]);
    expect(store.pagination).toBeNull();
    expect(store.page).toBe(1);
    expect(store.search).toBe('');
    expect(store.minLevel).toBeNull();
    expect(store.maxLevel).toBeNull();

    mockedPets.mockRejectedValueOnce(new Error('offline'));

    await store.load();

    expect(fail).toHaveBeenCalledWith('offline');
  });
});
