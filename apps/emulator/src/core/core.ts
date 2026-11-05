import { now, toIsoUtc } from './clock.ts';
import { CoreError } from './errors.ts';
import { LabelStatus, OrderStatus } from './statuses.ts';

export interface OrderLine {
  offerId: string;
  /** Идентификатор товара «на стороне площадки»; нужен, т.к. ship адресует товар по SKU, а не по offer_id. */
  sku: number;
  name: string;
  quantity: number;
  /** Цена за единицу, в рублях. */
  price: number;
}

export interface MpOrder {
  id: number;
  postingNumber: string;
  orderNumber: string;
  warehouse: { id: number; name: string };
  /** До какого времени продавцу нужно собрать заказ (ISO UTC). */
  cutoff: string;
  createdAt: string;
  lines: OrderLine[];
  status: OrderStatus;
  /** Уникальный ШК грузоместа (Code128), попадает на этикетку. */
  packageBarcode: string;
}

export interface LabelTask {
  id: number;
  postingNumber: string;
  status: LabelStatus;
  createdAt: string;
}

export interface NewOrderInput {
  warehouse: { id: number; name: string };
  cutoff: string;
  lines: { offerId: string; quantity: number; name?: string; price?: number }[];
}

export interface ListQuery {
  statuses?: OrderStatus[];
  cutoffFrom?: string;
  cutoffTo?: string;
  warehouseIds?: number[];
  sortDir: 'asc' | 'desc';
  limit: number;
  /** Непрозрачная строка из предыдущего ответа; пустая — с начала. */
  cursor: string;
}

export interface ListResult {
  orders: MpOrder[];
  cursor: string;
  hasNext: boolean;
}

const FIRST_POSTING_SEQ = 10_000_001;
const FIRST_ORDER_ID = 9_000_000_001;
const FIRST_SKU = 1_000_000_001;
const FIRST_TASK_ID = 5_000_000_001;

export function createCore() {
  let orders = new Map<string, MpOrder>();
  let tasks = new Map<number, LabelTask>();
  let skuByOffer = new Map<string, number>();
  let seq = 0;
  let taskSeq = 0;

  function skuFor(offerId: string): number {
    let sku = skuByOffer.get(offerId);
    if (sku === undefined) {
      sku = FIRST_SKU + skuByOffer.size;
      skuByOffer.set(offerId, sku);
    }
    return sku;
  }

  function requireOrder(postingNumber: string): MpOrder {
    const order = orders.get(postingNumber);
    if (!order) throw new CoreError('NOT_FOUND', `Отправление ${postingNumber} не найдено`);
    return order;
  }

  return {
    reset(): void {
      orders = new Map();
      tasks = new Map();
      skuByOffer = new Map();
      seq = 0;
      taskSeq = 0;
    },

    createOrder(input: NewOrderInput): MpOrder {
      if (input.lines.length === 0) throw new CoreError('INVALID_INPUT', 'Нужна хотя бы одна строка заказа');
      if (Number.isNaN(Date.parse(input.cutoff))) throw new CoreError('INVALID_INPUT', 'cutoff: некорректная дата');
      const number = FIRST_POSTING_SEQ + seq;
      const postingNumber = `${number}-0001-1`;
      const order: MpOrder = {
        id: FIRST_ORDER_ID + seq,
        postingNumber,
        orderNumber: `${number}-0001`,
        warehouse: input.warehouse,
        cutoff: toIsoUtc(input.cutoff),
        createdAt: now(),
        lines: input.lines.map((l) => ({
          offerId: l.offerId,
          sku: skuFor(l.offerId),
          name: l.name ?? l.offerId,
          quantity: l.quantity,
          price: l.price ?? 100,
        })),
        status: OrderStatus.NEW,
        packageBarcode: `EMUOZ${number}`,
      };
      seq += 1;
      orders.set(postingNumber, order);
      return order;
    },

    getOrder(postingNumber: string): MpOrder {
      return requireOrder(postingNumber);
    },

    listOrders(q: ListQuery): ListResult {
      const from = q.cutoffFrom === undefined ? undefined : Date.parse(q.cutoffFrom);
      const to = q.cutoffTo === undefined ? undefined : Date.parse(q.cutoffTo);
      const statuses = q.statuses ?? [OrderStatus.NEW, OrderStatus.PACKED];
      const matched = [...orders.values()]
        .filter((o) => statuses.includes(o.status))
        .filter((o) => from === undefined || Date.parse(o.cutoff) >= from)
        .filter((o) => to === undefined || Date.parse(o.cutoff) <= to)
        .filter((o) => !q.warehouseIds || q.warehouseIds.includes(o.warehouse.id))
        .sort((a, b) => Date.parse(a.cutoff) - Date.parse(b.cutoff) || a.id - b.id);
      if (q.sortDir === 'desc') matched.reverse();
      const offset = q.cursor === '' ? 0 : Number(q.cursor);
      if (!Number.isInteger(offset) || offset < 0) throw new CoreError('INVALID_INPUT', 'cursor: некорректное значение');
      const page = matched.slice(offset, offset + q.limit);
      const hasNext = offset + q.limit < matched.length;
      return { orders: page, cursor: hasNext ? String(offset + q.limit) : '', hasNext };
    },

    /** NEW → PACKED. Повтор для PACKED — успех без смены состояния (допущение стенда). */
    packOrder(postingNumber: string): MpOrder {
      const order = requireOrder(postingNumber);
      if (order.status === OrderStatus.CANCELLED) {
        throw new CoreError('INVALID_STATE', `Отправление ${postingNumber} отменено`);
      }
      order.status = OrderStatus.PACKED;
      return order;
    },

    /** Одно задание на отправление; атомарно: при ошибке ни одно задание не создаётся. */
    requestLabels(postingNumbers: string[]): LabelTask[] {
      for (const n of postingNumbers) {
        if (requireOrder(n).status !== OrderStatus.PACKED) {
          throw new CoreError('INVALID_STATE', `Отправление ${n}: этикетка доступна только после сборки`);
        }
      }
      return postingNumbers.map((postingNumber) => {
        const task: LabelTask = {
          id: FIRST_TASK_ID + taskSeq,
          postingNumber,
          status: LabelStatus.COMPLETED,
          createdAt: now(),
        };
        taskSeq += 1;
        tasks.set(task.id, task);
        return task;
      });
    },

    getLabelTask(id: number): LabelTask {
      const task = tasks.get(id);
      if (!task) throw new CoreError('NOT_FOUND', `Задание ${id} не найдено`);
      return task;
    },

    snapshot(): { orders: MpOrder[]; labelTasks: LabelTask[] } {
      return { orders: [...orders.values()], labelTasks: [...tasks.values()] };
    },
  };
}

export type Core = ReturnType<typeof createCore>;
