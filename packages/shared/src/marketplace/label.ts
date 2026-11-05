import { z } from 'zod';
import { AsyncFetchState } from '../common/async-fetch-state.js';
import { fileContentSchema, labelFormatSchema } from '../common/file.js';

/** Запрос этикеток: только по ссылкам площадки на грузоместа (INV-15). */
export const requestLabelsInputSchema = z.object({
  mpPackageRefs: z.array(z.string().min(1)).min(1),
  /** Желаемый формат из `capabilities.labelFormats`; не задан — адаптер берёт предпочтительный. */
  format: labelFormatSchema.optional(),
});
export type RequestLabelsInput = z.infer<typeof requestLabelsInputSchema>;

/**
 * Квитанция запроса этикеток: `ticketId` — ID задания площадки,
 * `null` — площадка отдаёт этикетки сразу (`capabilities.asyncLabels = false`).
 */
export const labelTicketSchema = z.object({
  ticketId: z.string().min(1).nullable(),
  mpPackageRefs: z.array(z.string().min(1)).min(1),
});
export type LabelTicket = z.infer<typeof labelTicketSchema>;

export const fetchLabelsInputSchema = labelTicketSchema;
export type FetchLabelsInput = LabelTicket;

/** Этикетка одного грузоместа (INV-15: этикетка принадлежит `Package`). */
export const labelFileSchema = z.object({
  mpPackageRef: z.string().min(1),
  format: labelFormatSchema,
  content: fileContentSchema,
  /** Значение ШК с этикетки — для контрольного скана, если площадка его отдаёт. */
  barcodeValue: z.string().min(1).optional(),
});
export type LabelFile = z.infer<typeof labelFileSchema>;

/** Результат получения этикеток; `NOT_READY` — повторить позже (`§14.4`). */
export const fetchLabelsResultSchema = z.discriminatedUnion('state', [
  z.object({
    state: z.literal(AsyncFetchState.READY),
    labels: z.array(labelFileSchema).min(1),
  }),
  z.object({
    state: z.literal(AsyncFetchState.NOT_READY),
    /** Рекомендуемая пауза до повтора, секунды. */
    retryAfterSec: z.number().int().nonnegative().optional(),
  }),
  z.object({
    state: z.literal(AsyncFetchState.FAILED),
    errorMessage: z.string().min(1),
  }),
]);
export type FetchLabelsResult = z.infer<typeof fetchLabelsResultSchema>;
