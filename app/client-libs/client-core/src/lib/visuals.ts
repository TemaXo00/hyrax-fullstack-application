import type { CosmeticSlot } from '@org/types';

const FILE_CONTENT_BASE = '/api/files';

/**
 * Ссылка на содержимое загруженного файла. Если файла нет, возвращается
 * локальная картинка-заглушка, чтобы интерфейс не оставался пустым.
 */
export function resolveImageUrl(
  imageId: string | null | undefined,
  fallback: string,
): string {
  return imageId ? `${FILE_CONTENT_BASE}/${imageId}/content` : fallback;
}

export function getCosmeticFallback(slot: CosmeticSlot): string {
  if (slot === 'BACKGROUND') {
    return '/cosmetics/background.png';
  }

  if (slot === 'ACCESSORY') {
    return '/cosmetics/accessory.png';
  }

  return '/cosmetics/hat.png';
}

export const FOOD_FALLBACK_IMAGE = '/items/food.png';
export const UPGRADE_FALLBACK_IMAGE = '/items/upgrade.png';
export const ACHIEVEMENT_FALLBACK_IMAGE = '/items/achievement.png';

export interface RoomTheme {
  sky: string;
  floor: string;
  label: string;
  ink: string;
}

const DEFAULT_ROOM: RoomTheme = {
  sky: 'var(--room-sky)',
  floor: 'var(--room-floor)',
  label: 'Тёплая комната',
  ink: 'var(--room-ink)',
};

const ROOM_THEMES: Array<{ match: string; theme: RoomTheme }> = [
  {
    match: 'закат',
    theme: {
      sky: 'linear-gradient(180deg, #f7ddc0 0%, #efb29a 58%, #dc9685 100%)',
      floor: '#c98572',
      label: 'Закат',
      ink: '#6d4238',
    },
  },
  {
    match: 'космическ',
    theme: {
      sky: 'linear-gradient(180deg, #262c47 0%, #3f466b 58%, #66638d 100%)',
      floor: '#3a3f5f',
      label: 'Космос',
      ink: '#e8e5f5',
    },
  },
  {
    match: 'лес',
    theme: {
      sky: 'linear-gradient(180deg, #dfe8ce 0%, #c7d6b2 58%, #aec394 100%)',
      floor: '#94ab7d',
      label: 'Лес',
      ink: '#3f5234',
    },
  },
  {
    match: 'мор',
    theme: {
      sky: 'linear-gradient(180deg, #dceef0 0%, #b7dce0 58%, #8ec6cb 100%)',
      floor: '#7fb4b8',
      label: 'Море',
      ink: '#315e62',
    },
  },
];

export function getRoomTheme(backgroundName: string | null): RoomTheme {
  if (!backgroundName) {
    return DEFAULT_ROOM;
  }

  const normalized = backgroundName.toLowerCase();
  const matched = ROOM_THEMES.find((entry) => normalized.includes(entry.match));

  return matched?.theme ?? DEFAULT_ROOM;
}

interface ImageMatch {
  match: string;
  image: string;
}

function pickImage(
  name: string | null | undefined,
  matches: ImageMatch[],
  fallback: string,
): string {
  if (!name) {
    return fallback;
  }

  const normalized = name.toLowerCase();
  const matched = matches.find((entry) => normalized.includes(entry.match));

  return matched?.image ?? fallback;
}

const FOOD_IMAGES: ImageMatch[] = [
  { match: 'морков', image: '/items/food-carrot.svg' },
  { match: 'яблок', image: '/items/food-apple.svg' },
  { match: 'рыб', image: '/items/food-fish.svg' },
  { match: 'корм', image: '/items/food-feast.svg' },
];

export function getFoodImage(name: string | null | undefined): string {
  return pickImage(name, FOOD_IMAGES, FOOD_FALLBACK_IMAGE);
}

const COSMETIC_IMAGES: ImageMatch[] = [
  { match: 'цилиндр', image: '/cosmetics/hat-tophat.svg' },
  { match: 'кепка', image: '/cosmetics/hat-cap.svg' },
  { match: 'очки', image: '/cosmetics/accessory-sunglasses.svg' },
  { match: 'цепь', image: '/cosmetics/accessory-chain.svg' },
  { match: 'закат', image: '/cosmetics/background-sunset.svg' },
  { match: 'космическ', image: '/cosmetics/background-space.svg' },
  { match: 'лес', image: '/cosmetics/background-forest.svg' },
  { match: 'мор', image: '/cosmetics/background-sea.svg' },
];

export function getCosmeticImage(
  name: string | null | undefined,
  slot: CosmeticSlot,
): string {
  return pickImage(name, COSMETIC_IMAGES, getCosmeticFallback(slot));
}

const UPGRADE_IMAGES: ImageMatch[] = [
  { match: 'лап', image: '/items/upgrade-paw.svg' },
  { match: 'хвост', image: '/items/upgrade-tail.svg' },
  { match: 'кормуш', image: '/items/upgrade-feeder.svg' },
  { match: 'дом', image: '/items/upgrade-house.svg' },
];

export function getUpgradeImage(name: string | null | undefined): string {
  return pickImage(name, UPGRADE_IMAGES, UPGRADE_FALLBACK_IMAGE);
}

const ACHIEVEMENT_IMAGES: ImageMatch[] = [
  { match: 'первые клики', image: '/items/achievement-clicks.svg' },
  { match: 'обед', image: '/items/achievement-feast.svg' },
  { match: 'взросление', image: '/items/achievement-growth.svg' },
  { match: 'богач', image: '/items/achievement-rich.svg' },
  { match: 'постоянный', image: '/items/achievement-streak.svg' },
];

export function getAchievementImage(title: string | null | undefined): string {
  return pickImage(title, ACHIEVEMENT_IMAGES, ACHIEVEMENT_FALLBACK_IMAGE);
}

const FOOD_GLYPHS: Record<string, string> = {
  морковка: '🥕',
  яблоко: '🍎',
  рыбка: '🐟',
  корм: '🥣',
  пирожное: '🧁',
  арбуз: '🍉',
};

export function getFoodGlyph(name: string): string {
  const normalized = name.toLowerCase();
  const matched = Object.entries(FOOD_GLYPHS).find(([key]) =>
    normalized.includes(key),
  );

  return matched?.[1] ?? '🥣';
}

const COSMETIC_GLYPHS: Record<string, string> = {
  кепка: '🧢',
  цилиндр: '🎩',
  очки: '🕶️',
  цепь: '📿',
  закат: '🌅',
  космическ: '🌌',
};

export function getCosmeticGlyph(name: string, slot?: CosmeticSlot): string {
  const normalized = name.toLowerCase();
  const matched = Object.entries(COSMETIC_GLYPHS).find(([key]) =>
    normalized.includes(key),
  );

  if (matched) {
    return matched[1];
  }

  if (slot === 'HAT') {
    return '🎩';
  }

  if (slot === 'BACKGROUND') {
    return '🖼️';
  }

  return '✨';
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.ceil(totalSeconds));

  if (seconds < 60) {
    return `${seconds} с`;
  }

  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;

  return rest > 0 ? `${minutes} м ${rest} с` : `${minutes} м`;
}

export function pluralize(
  count: number,
  one: string,
  few: string,
  many: string,
): string {
  const mod10 = count % 10;
  const mod100 = count % 100;

  if (mod10 === 1 && mod100 !== 11) {
    return one;
  }

  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) {
    return few;
  }

  return many;
}
