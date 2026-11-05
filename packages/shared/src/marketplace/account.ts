import { z } from 'zod';
import { isoDateTimeSchema } from '../common/date-time.js';

/**
 * Склад продавца, заведённый на площадке. Продавец выбирает, какой из них
 * соответствует физическому складу WMS (`14-15-integrations.md §14.5`).
 */
export const marketplaceWarehouseSchema = z.object({
  mpWarehouseId: z.string().min(1),
  name: z.string().min(1),
  isActive: z.boolean(),
});
export type MarketplaceWarehouse = z.infer<typeof marketplaceWarehouseSchema>;

/**
 * Результат проверки учётных данных аккаунта (`§14.5`): годны ли, когда истекают,
 * какие права. Сами значения прав — непрозрачные строки площадки, ядро их не разбирает (INV-04).
 * Учётные данные не попадают ни в контракт, ни в логи (INV-10).
 */
export const credentialsCheckResultSchema = z.object({
  valid: z.boolean(),
  /** Срок действия ключа в UTC или `null`, если площадка его не сообщает (INV-02). */
  expiresAt: isoDateTimeSchema.nullable(),
  scopes: z.array(z.string().min(1)),
  /** Причина, по которой ключ не годен (без содержимого самого ключа, INV-10). */
  errorMessage: z.string().min(1).optional(),
});
export type CredentialsCheckResult = z.infer<typeof credentialsCheckResultSchema>;
