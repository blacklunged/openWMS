import type { LabelTask, MpOrder } from '../../core/core.ts';
import { CoreError } from '../../core/errors.ts';
import { OrderStatus } from '../../core/statuses.ts';

// Статусы Ozon — только здесь (INV-12, INV-04). Источник: docs/api-refs/ozon/posting-fbs-*.md.
const STATUS_TO_OZON = {
  [OrderStatus.NEW]: { status: 'awaiting_packaging', substatus: 'posting_created' },
  // Подстатус после ship источником не назван (posting-fbs-get.md, «Не подтверждено»): допущение стенда.
  [OrderStatus.PACKED]: { status: 'awaiting_deliver', substatus: 'posting_not_in_carriage' },
  [OrderStatus.CANCELLED]: { status: 'cancelled', substatus: 'posting_canceled' },
} as const;

const OZON_TO_STATUS: Record<string, OrderStatus> = {
  awaiting_packaging: OrderStatus.NEW,
  awaiting_deliver: OrderStatus.PACKED,
  cancelled: OrderStatus.CANCELLED,
};

/** Статусы Ozon, которых нет в ядре (delivering и т.д.), отбрасываются: таких отправлений в стенде нет. */
export function toCoreStatuses(ozon: string[]): OrderStatus[] {
  return ozon.flatMap((s) => {
    const mapped = OZON_TO_STATUS[s];
    return mapped ? [mapped] : [];
  });
}

const CURRENCY = 'RUB';
const TASK_TYPE_BIG = 'big_label';
const LABEL_STATUS_COMPLETED = 'completed';

function deliveryMethod(o: MpOrder) {
  return {
    id: o.warehouse.id,
    name: 'Тестовый способ доставки',
    warehouse_id: o.warehouse.id,
    warehouse: o.warehouse.name,
    tpl_provider_id: 1,
    tpl_provider: 'Тестовая служба',
  };
}

function common(o: MpOrder) {
  return {
    posting_number: o.postingNumber,
    order_id: o.id,
    order_number: o.orderNumber,
    ...STATUS_TO_OZON[o.status],
    delivery_method: deliveryMethod(o),
    in_process_at: o.createdAt,
    shipment_date: o.cutoff,
    available_actions: o.status === OrderStatus.NEW ? ['ship', 'ship_async'] : [],
  };
}

/** Элемент postings[] в v4 unfulfilled/list: price — объект {amount, currency}. */
export function toListPosting(o: MpOrder) {
  return {
    ...common(o),
    products: o.lines.map((l) => ({
      offer_id: l.offerId,
      name: l.name,
      sku: l.sku,
      quantity: l.quantity,
      price: { amount: String(l.price), currency: CURRENCY },
    })),
  };
}

/** result в v3 get: price — строка, рядом currency_code. */
export function toDetailPosting(o: MpOrder) {
  return {
    ...common(o),
    products: o.lines.map((l) => ({
      offer_id: l.offerId,
      name: l.name,
      sku: l.sku,
      quantity: l.quantity,
      price: l.price.toFixed(4),
      currency_code: CURRENCY,
    })),
  };
}

export function toShipAdditionalData(o: MpOrder) {
  return {
    posting_number: o.postingNumber,
    products: o.lines.map((l) => ({
      offer_id: l.offerId,
      name: l.name,
      sku: l.sku,
      quantity: l.quantity,
      price: String(l.price),
      currency_code: CURRENCY,
      mandatory_mark: [] as string[],
    })),
  };
}

export function toCreatedTask(t: LabelTask) {
  return { task_id: t.id, task_type: TASK_TYPE_BIG };
}

export function toLabelStatus(fileUrl: string) {
  return {
    status: { code: LABEL_STATUS_COMPLETED, postings_count: 1, printed_postings_count: 1, unprinted_postings: [] as never[] },
    file_url: fileUrl,
  };
}

// rpcStatus: коды int32 взяты из google.rpc.Code (источник значений `code` не описывает — допущение стенда).
const ERROR_BY_KIND = {
  NOT_FOUND: { http: 404, code: 5 },
  INVALID_STATE: { http: 400, code: 3 },
  INVALID_INPUT: { http: 400, code: 3 },
} as const;

export function rpcStatus(code: number, message: string) {
  return { code, message, details: [] as never[] };
}

export function toHttpError(e: CoreError) {
  const m = ERROR_BY_KIND[e.kind];
  return { http: m.http, body: rpcStatus(m.code, e.message) };
}
