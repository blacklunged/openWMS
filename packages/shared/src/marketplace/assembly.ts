import { z } from 'zod';

/** Позиция грузоместа при подтверждении сборки. */
export const assemblyPackageItemSchema = z.object({
  /** Артикул продавца на площадке (`offer_id`, INV-14). */
  offerId: z.string().min(1),
  quantity: z.number().int().positive(),
  /** Коды маркировки (ЧЗ) экземпляров — по одному на единицу маркируемого товара. */
  markingCodes: z.array(z.string().min(1)).optional(),
});
export type AssemblyPackageItem = z.infer<typeof assemblyPackageItemSchema>;

/** Грузоместо (`Package`) в запросе подтверждения сборки. */
export const assemblyPackageSchema = z.object({
  /**
   * Внутренний код грузоместа WMS (`PKG…`, INV-16) — ключ, по которому ответ площадки
   * сопоставляется с грузоместом (INV-15).
   */
  packageRef: z.string().min(1),
  items: z.array(assemblyPackageItemSchema).min(1),
});
export type AssemblyPackage = z.infer<typeof assemblyPackageSchema>;

export const confirmAssemblyInputSchema = z.object({
  externalOrderId: z.string().min(1),
  packages: z.array(assemblyPackageSchema).min(1),
});
export type ConfirmAssemblyInput = z.infer<typeof confirmAssemblyInputSchema>;

/**
 * Результат подтверждения сборки: ссылка площадки на каждое грузоместо.
 * По `mpPackageRef` затем запрашивается этикетка (INV-15).
 */
export const confirmAssemblyResultSchema = z.object({
  packages: z
    .array(
      z.object({
        /** Внутренний код грузоместа из запроса. */
        packageRef: z.string().min(1),
        /** Ссылка площадки на грузоместо (отправление/задание/коробка). */
        mpPackageRef: z.string().min(1),
      }),
    )
    .min(1),
});
export type ConfirmAssemblyResult = z.infer<typeof confirmAssemblyResultSchema>;
