import { z } from 'zod';

/**
 * Статус этикетки площадки на грузоместе (`13-entities.md §13.1`, `Package`).
 *
 * Этикетка принадлежит грузоместу, а не заказу, и берётся только из API площадки
 * (INV-15): `NOT_REQUESTED` → `PENDING` (запрошена/формируется) → `READY` | `FAILED`.
 */
export const PackageLabelStatus = {
  NOT_REQUESTED: 'NOT_REQUESTED',
  PENDING: 'PENDING',
  READY: 'READY',
  FAILED: 'FAILED',
} as const;
export type PackageLabelStatus = (typeof PackageLabelStatus)[keyof typeof PackageLabelStatus];
export const packageLabelStatusSchema = z.enum(PackageLabelStatus);
