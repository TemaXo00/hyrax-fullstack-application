import { PAYMENT_CONFIG } from '@org/validation-config';

export const PAYMENT_MESSAGES = {
  OFFER_NOT_FOUND: 'Платёжное предложение не найдено',
  OFFER_INACTIVE: 'Платёжное предложение недоступно',
  REWARD_ITEM_NOT_FOUND: 'Предмет для награды не найден',
  INVALID_PRICE: 'Укажите цену в монетах или в реальной валюте',
  INVALID_REWARD: 'Укажите награду в монетах или предмете',
  INVALID_COIN_PACK: 'Набор монет должен иметь цену в реальной валюте',
  INVALID_COIN_PURCHASE: 'Покупка за монеты должна иметь цену в монетах',
  INSUFFICIENT_COINS: (price: number, balance: string): string =>
    `Недостаточно монет: нужно ${price}, на балансе ${balance}`,
  NAME_VALIDATION: {
    NOT_EMPTY: 'Название предложения не должно быть пустым',
    TYPE: 'Название предложения должно быть строкой',
    LENGTH: `Название предложения должно содержать от ${PAYMENT_CONFIG.NAME_MIN_LENGTH} до ${PAYMENT_CONFIG.NAME_MAX_LENGTH} символов`,
  },
  DESCRIPTION_VALIDATION: {
    TYPE: 'Описание предложения должно быть строкой',
    MAX: `Описание предложения должно содержать не более ${PAYMENT_CONFIG.DESCRIPTION_MAX_LENGTH} символов`,
  },
  TYPE_VALIDATION: {
    INVALID: 'Недопустимый тип платёжного предложения',
  },
  PRICE_CENTS_VALIDATION: {
    TYPE: 'Цена в реальной валюте должна быть числом',
    MIN: `Минимальная цена в реальной валюте — ${PAYMENT_CONFIG.PRICE_CENTS_MIN}`,
    MAX: `Максимальная цена в реальной валюте — ${PAYMENT_CONFIG.PRICE_CENTS_MAX}`,
  },
  PRICE_COINS_VALIDATION: {
    TYPE: 'Цена в монетах должна быть числом',
    MIN: `Минимальная цена в монетах — ${PAYMENT_CONFIG.PRICE_COINS_MIN}`,
    MAX: `Максимальная цена в монетах — ${PAYMENT_CONFIG.PRICE_COINS_MAX}`,
  },
  REWARD_COINS_VALIDATION: {
    TYPE: 'Награда в монетах должна быть числом',
    MIN: `Минимальная награда в монетах — ${PAYMENT_CONFIG.REWARD_COINS_MIN}`,
    MAX: `Максимальная награда в монетах — ${PAYMENT_CONFIG.REWARD_COINS_MAX}`,
  },
  SORT_ORDER_VALIDATION: {
    TYPE: 'Порядок сортировки должен быть числом',
    MIN: `Минимальный порядок сортировки — ${PAYMENT_CONFIG.SORT_ORDER_MIN}`,
    MAX: `Максимальный порядок сортировки — ${PAYMENT_CONFIG.SORT_ORDER_MAX}`,
  },
  IMAGE_ID_VALIDATION: {
    TYPE: 'Идентификатор изображения должен быть строкой',
  },
  REWARD_ITEM_VALIDATION: {
    TYPE: 'Идентификатор предмета должен быть строкой',
  },
} as const;
