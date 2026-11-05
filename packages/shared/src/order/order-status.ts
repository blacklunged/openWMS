import { z } from 'zod';

/**
 * Внутренний статус заказа WMS (`13-entities.md §13.2`).
 *
 * ```
 * NEW ─► IN_WAVE ─► PICKING ─► PICKED ─► (SORTED) ─► PACKED ─► IN_SHIPMENT ─► HANDED_OVER
 *   │                                                                              │
 *   ├─► NO_STOCK (оверселлинг)                                        DELIVERED / RETURNED
 *   ├─► DATA_ERROR (несопоставленный оффер)
 *   └─► CANCELLED (с любого этапа до HANDED_OVER)
 * ```
 *
 * Единственный источник статусов (INV-12). Статусы площадок сюда не попадают,
 * их маппинг — в адаптерах (INV-04).
 */
export const OrderStatus = {
  NEW: 'NEW',
  IN_WAVE: 'IN_WAVE',
  PICKING: 'PICKING',
  PICKED: 'PICKED',
  SORTED: 'SORTED',
  PACKED: 'PACKED',
  IN_SHIPMENT: 'IN_SHIPMENT',
  HANDED_OVER: 'HANDED_OVER',
  DELIVERED: 'DELIVERED',
  RETURNED: 'RETURNED',
  NO_STOCK: 'NO_STOCK',
  DATA_ERROR: 'DATA_ERROR',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];
export const orderStatusSchema = z.enum(OrderStatus);
