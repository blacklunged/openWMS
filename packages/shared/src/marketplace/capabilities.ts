import { z } from 'zod';
import { labelFormatSchema } from '../common/file.js';

/**
 * На что площадка выдаёт этикетку (`14-15-integrations.md §14.4`):
 * грузоместо отправления, сборочное задание или коробку заказа.
 */
export const LabelUnit = {
  POSTING_PACKAGE: 'POSTING_PACKAGE',
  ASSEMBLY_TASK: 'ASSEMBLY_TASK',
  BOX: 'BOX',
} as const;
export type LabelUnit = (typeof LabelUnit)[keyof typeof LabelUnit];
export const labelUnitSchema = z.enum(LabelUnit);

/**
 * Момент, с которого этикетка доступна на площадке (`§14.4`):
 * после подтверждения сборки, после добавления в отгрузку или после передачи состава коробок.
 */
export const LabelAvailableAt = {
  PACK_CONFIRMED: 'PACK_CONFIRMED',
  ADDED_TO_SHIPMENT: 'ADDED_TO_SHIPMENT',
  BOXES_SET: 'BOXES_SET',
} as const;
export type LabelAvailableAt = (typeof LabelAvailableAt)[keyof typeof LabelAvailableAt];
export const labelAvailableAtSchema = z.enum(LabelAvailableAt);

/**
 * Возможности площадки: ядро принимает решения по ним, а не по названию площадки (INV-04).
 */
export const marketplaceCapabilitiesSchema = z.object({
  labelUnit: labelUnitSchema,
  labelAvailableAt: labelAvailableAtSchema,
  /** Форматы этикеток, которые площадка умеет отдавать; первый — предпочтительный. */
  labelFormats: z.array(labelFormatSchema).min(1),
  /** true — этикетки формируются заданием (`requestLabels` → `fetchLabels` с повтором). */
  asyncLabels: z.boolean(),
});
export type MarketplaceCapabilities = z.infer<typeof marketplaceCapabilitiesSchema>;
