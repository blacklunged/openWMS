import { z } from 'zod';
import { AsyncFetchState } from '../common/async-fetch-state.js';
import { isoDateSchema, isoDateTimeSchema } from '../common/date-time.js';
import { fileContentSchema, fileFormatSchema } from '../common/file.js';

/**
 * Нейтральное состояние отгрузки на площадке (акт / поставка / отгрузка).
 * Названия статусов площадок — в адаптерах (INV-04).
 */
export const ExternalShipmentState = {
  /** Создана, состав ещё можно менять. */
  OPEN: 'OPEN',
  /** Подтверждена/передана в доставку, состав зафиксирован. */
  CLOSED: 'CLOSED',
  CANCELLED: 'CANCELLED',
  UNKNOWN: 'UNKNOWN',
} as const;
export type ExternalShipmentState =
  (typeof ExternalShipmentState)[keyof typeof ExternalShipmentState];
export const externalShipmentStateSchema = z.enum(ExternalShipmentState);

/** Отгрузка на стороне площадки. Времена — UTC (INV-02). */
export const externalShipmentSchema = z.object({
  externalShipmentId: z.string().min(1),
  state: externalShipmentStateSchema,
  closedAt: isoDateTimeSchema.optional(),
  /** Значение ШК/QR отгрузки, если площадка его выдаёт. */
  barcodeValue: z.string().min(1).optional(),
});
export type ExternalShipment = z.infer<typeof externalShipmentSchema>;

/** Создание отгрузки по ключу группировки WMS (`11-shipment.md §11`). */
export const createExternalShipmentInputSchema = z.object({
  mpWarehouseId: z.string().min(1),
  shipDate: isoDateSchema,
  /** Точка сдачи / способ передачи на стороне площадки. */
  dropOffId: z.string().min(1).optional(),
  externalOrderIds: z.array(z.string().min(1)).min(1),
});
export type CreateExternalShipmentInput = z.infer<typeof createExternalShipmentInputSchema>;

/** Закрытие отгрузки; состав передаётся, если площадка требует его уточнить перед закрытием. */
export const closeExternalShipmentInputSchema = z.object({
  externalShipmentId: z.string().min(1),
  externalOrderIds: z.array(z.string().min(1)).optional(),
});
export type CloseExternalShipmentInput = z.infer<typeof closeExternalShipmentInputSchema>;

/** Вид документа отгрузки, который формирует площадка (`12-documents.md §12.2`). */
export const ShipmentDocumentKind = {
  /** Акт приёма-передачи / документ поставки. */
  ACT: 'ACT',
  /** ШК/QR отгрузки для сдачи. */
  BARCODE: 'BARCODE',
  /** Транспортный документ. */
  WAYBILL: 'WAYBILL',
} as const;
export type ShipmentDocumentKind = (typeof ShipmentDocumentKind)[keyof typeof ShipmentDocumentKind];
export const shipmentDocumentKindSchema = z.enum(ShipmentDocumentKind);

export const shipmentDocumentSchema = z.object({
  kind: shipmentDocumentKindSchema,
  format: fileFormatSchema,
  content: fileContentSchema,
});
export type ShipmentDocument = z.infer<typeof shipmentDocumentSchema>;

/** Документы отгрузки формируются не сразу: `NOT_READY` — повторить позже (`§15.4`). */
export const fetchShipmentDocumentsResultSchema = z.discriminatedUnion('state', [
  z.object({
    state: z.literal(AsyncFetchState.READY),
    documents: z.array(shipmentDocumentSchema).min(1),
  }),
  z.object({
    state: z.literal(AsyncFetchState.NOT_READY),
    retryAfterSec: z.number().int().nonnegative().optional(),
  }),
  z.object({
    state: z.literal(AsyncFetchState.FAILED),
    errorMessage: z.string().min(1),
  }),
]);
export type FetchShipmentDocumentsResult = z.infer<typeof fetchShipmentDocumentsResultSchema>;
