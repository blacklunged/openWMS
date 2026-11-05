import { z } from 'zod';

/**
 * Идентификатор маркетплейса. Единственное место, где ядро знает о площадке —
 * этот код для выбора адаптера; всё остальное (пути, версии методов, статусы)
 * живёт в адаптерах (INV-04).
 */
export const MarketplaceCode = {
  OZON: 'ozon',
  WB: 'wb',
  YM: 'ym',
} as const;
export type MarketplaceCode = (typeof MarketplaceCode)[keyof typeof MarketplaceCode];
export const marketplaceCodeSchema = z.enum(MarketplaceCode);
