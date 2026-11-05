// Статусы ядра эмулятора — единственное место (INV-12). Остальные статусы
// из docs/context/16-emulator.md §16.2 (IN_SHIPMENT, HANDED_OVER, DELIVERED) — v2.
// Статусы площадок (Ozon) живут только в facades/.

export const OrderStatus = {
  NEW: 'NEW',
  PACKED: 'PACKED',
  CANCELLED: 'CANCELLED',
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

// В v0 задание на этикетку создаётся сразу готовым (SimClock вне объёма).
export const LabelStatus = {
  COMPLETED: 'COMPLETED',
} as const;
export type LabelStatus = (typeof LabelStatus)[keyof typeof LabelStatus];
