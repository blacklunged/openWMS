import { z } from 'zod';
import { isoDateSchema, isoDateTimeSchema } from '../common/date-time.js';

/**
 * Нейтральное состояние внешнего заказа (отправления / сборочного задания / заказа).
 * Названия статусов площадок в ядро не попадают: маппинг делает адаптер (INV-04).
 */
export const ExternalOrderState = {
  /** Площадка ждёт сборки продавцом. */
  PENDING_ASSEMBLY: 'PENDING_ASSEMBLY',
  /** Сборка подтверждена, заказ ждёт передачи перевозчику. */
  ASSEMBLED: 'ASSEMBLED',
  /** Передан перевозчику / в доставке. */
  IN_DELIVERY: 'IN_DELIVERY',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
  /** Площадка не приняла заказ при передаче (расхождение на приёмке). */
  HANDOVER_REJECTED: 'HANDOVER_REJECTED',
  /** Состояние, которое адаптер не смог отнести ни к одному из перечисленных. */
  UNKNOWN: 'UNKNOWN',
} as const;
export type ExternalOrderState = (typeof ExternalOrderState)[keyof typeof ExternalOrderState];
export const externalOrderStateSchema = z.enum(ExternalOrderState);

/** Строка внешнего заказа. Сопоставление с товаром — по `offerId`, не по ШК (INV-14). */
export const externalOrderLineSchema = z.object({
  /** ID строки на площадке, если площадка его отдаёт (для частичных операций). */
  externalLineId: z.string().min(1).optional(),
  /** Артикул продавца на площадке (`offer_id`) — ключ сопоставления через `MarketplaceListing` (INV-14). */
  offerId: z.string().min(1),
  quantity: z.number().int().positive(),
});
export type ExternalOrderLine = z.infer<typeof externalOrderLineSchema>;

/** Внешний заказ площадки в нейтральном виде. Все времена — UTC (INV-02). */
export const externalOrderSchema = z.object({
  /**
   * Внешний ID заказа/отправления на площадке. Вместе с аккаунтом даёт
   * уникальность заказа в WMS (INV-03).
   */
  externalOrderId: z.string().min(1),
  /** Человекочитаемый номер отправления/задания, если он отличается от ID. */
  externalNumber: z.string().min(1).optional(),
  /** Склад продавца, заведённый на площадке (WMS берёт только заказы своего склада). */
  mpWarehouseId: z.string().min(1),
  /** Точка сдачи / способ передачи на стороне площадки — для группировки в отгрузки (`§11`). */
  dropOffId: z.string().min(1).optional(),
  state: externalOrderStateSchema,
  createdAt: isoDateTimeSchema,
  /** Крайнее время сборки (cut-off). */
  cutoffAt: isoDateTimeSchema.optional(),
  /** Плановая дата отгрузки, если площадка её сообщает. */
  shipDate: isoDateSchema.optional(),
  lines: z.array(externalOrderLineSchema).min(1),
});
export type ExternalOrder = z.infer<typeof externalOrderSchema>;

/** Фильтр выборки заказов. Курсор — непрозрачная строка площадки (`§15.3`, `§15.4`). */
export const externalOrderQuerySchema = z.object({
  mpWarehouseId: z.string().min(1).optional(),
  states: z.array(externalOrderStateSchema).min(1).optional(),
  /** Окно изменений: заказы, изменённые не раньше этого момента. */
  changedSince: isoDateTimeSchema.optional(),
  /** Окно cut-off: заказы с крайним сроком сборки не позже этого момента. */
  cutoffUntil: isoDateTimeSchema.optional(),
  cursor: z.string().min(1).nullable().optional(),
  limit: z.number().int().positive().optional(),
});
export type ExternalOrderQuery = z.infer<typeof externalOrderQuerySchema>;

/** Страница заказов: курсор и признак продолжения — для опроса потоками (`§15.1`). */
export const externalOrderPageSchema = z.object({
  orders: z.array(externalOrderSchema),
  /** Курсор для следующей страницы; `null` — продолжения нет. */
  cursor: z.string().min(1).nullable(),
  hasNext: z.boolean(),
});
export type ExternalOrderPage = z.infer<typeof externalOrderPageSchema>;

/** Нейтральная причина отмены заказа продавцом; код площадки подставляет адаптер (INV-04). */
export const CancelReason = {
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  DAMAGED: 'DAMAGED',
  OTHER: 'OTHER',
} as const;
export type CancelReason = (typeof CancelReason)[keyof typeof CancelReason];
export const cancelReasonSchema = z.enum(CancelReason);

export const cancelExternalOrderInputSchema = z.object({
  externalOrderId: z.string().min(1),
  reason: cancelReasonSchema,
  comment: z.string().min(1).optional(),
});
export type CancelExternalOrderInput = z.infer<typeof cancelExternalOrderInputSchema>;
