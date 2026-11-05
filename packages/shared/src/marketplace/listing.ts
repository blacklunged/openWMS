import { z } from 'zod';

/**
 * Коды из карточки товара на площадке: нужны для печати на упаковке, возвратов
 * и отчёта о согласованности (`§14.4`). Сопоставление заказа с товаром идёт по
 * `offerId`, а не по этим кодам (INV-14).
 */
export const listingBarcodesSchema = z.object({
  /** Артикул продавца на площадке (`offer_id`). */
  offerId: z.string().min(1),
  /** ID товара на стороне площадки, если он есть. */
  externalProductId: z.string().min(1).optional(),
  barcodes: z.array(z.string().min(1)),
});
export type ListingBarcodes = z.infer<typeof listingBarcodesSchema>;

export const listingBarcodesQuerySchema = z.object({
  /** Ограничить выборку артикулами; не задано — весь каталог аккаунта. */
  offerIds: z.array(z.string().min(1)).min(1).optional(),
  cursor: z.string().min(1).nullable().optional(),
  limit: z.number().int().positive().optional(),
});
export type ListingBarcodesQuery = z.infer<typeof listingBarcodesQuerySchema>;

export const listingBarcodesPageSchema = z.object({
  items: z.array(listingBarcodesSchema),
  cursor: z.string().min(1).nullable(),
  hasNext: z.boolean(),
});
export type ListingBarcodesPage = z.infer<typeof listingBarcodesPageSchema>;
