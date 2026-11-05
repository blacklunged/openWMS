import { z } from 'zod';

/**
 * Остаток для отправки на площадку: количество доступного к продаже по артикулу и складу.
 * В WMS остаток считается только по движениям (INV-01); сюда попадает итоговое число.
 */
export const stockUpdateItemSchema = z.object({
  /** Артикул продавца на площадке (`offer_id`, INV-14). */
  offerId: z.string().min(1),
  mpWarehouseId: z.string().min(1),
  quantity: z.number().int().nonnegative(),
});
export type StockUpdateItem = z.infer<typeof stockUpdateItemSchema>;

/** Результат по каждой паре «артикул × склад»: площадки отвечают частичными ошибками. */
export const stockUpdateResultItemSchema = z.object({
  offerId: z.string().min(1),
  mpWarehouseId: z.string().min(1),
  accepted: z.boolean(),
  errorMessage: z.string().min(1).optional(),
});
export type StockUpdateResultItem = z.infer<typeof stockUpdateResultItemSchema>;

export const stockUpdateResultSchema = z.object({
  items: z.array(stockUpdateResultItemSchema),
});
export type StockUpdateResult = z.infer<typeof stockUpdateResultSchema>;
