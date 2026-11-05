import { describe, expect, it } from 'vitest';
import {
  AsyncFetchState,
  ExternalOrderState,
  MarketplaceCode,
  OrderStatus,
  PackageLabelStatus,
  externalOrderSchema,
  fetchLabelsResultSchema,
  isoDateTimeSchema,
  marketplaceCapabilitiesSchema,
  LabelAvailableAt,
  LabelUnit,
  LabelFormat,
} from '../src/index.js';

// Значения в тестах вымышленные (INV-17).
const order = {
  externalOrderId: 'EMU-0000001-0001',
  externalNumber: 'EMU-0000001-0001',
  mpWarehouseId: 'EMU-WH-1',
  state: ExternalOrderState.PENDING_ASSEMBLY,
  createdAt: '2026-11-05T09:30:00.000Z',
  cutoffAt: '2026-11-05T11:00:00.000Z',
  lines: [{ offerId: 'DEMO-OFFER-1', quantity: 2 }],
};

describe('время в контракте', () => {
  it('принимает ISO 8601 в UTC', () => {
    expect(isoDateTimeSchema.parse('2026-11-05T09:30:00.000Z')).toBe('2026-11-05T09:30:00.000Z');
  });

  // INV-02: хранение и передача только в UTC, смещения в контракт не пропускаем.
  it('отклоняет время со смещением вместо UTC', () => {
    expect(isoDateTimeSchema.safeParse('2026-11-05T12:30:00+03:00').success).toBe(false);
  });
});

describe('внешний заказ', () => {
  it('разбирает нейтральный заказ площадки', () => {
    const parsed = externalOrderSchema.parse(order);
    // INV-14: строка заказа несёт артикул продавца, а не штрихкод.
    expect(parsed.lines[0]?.offerId).toBe('DEMO-OFFER-1');
  });

  it('требует хотя бы одну строку', () => {
    expect(externalOrderSchema.safeParse({ ...order, lines: [] }).success).toBe(false);
  });
});

describe('этикетки и возможности площадки', () => {
  it('разбирает ответ «этикетка ещё не готова»', () => {
    const result = fetchLabelsResultSchema.parse({
      state: AsyncFetchState.NOT_READY,
      retryAfterSec: 10,
    });
    expect(result.state).toBe(AsyncFetchState.NOT_READY);
  });

  it('разбирает capabilities', () => {
    const capabilities = marketplaceCapabilitiesSchema.parse({
      labelUnit: LabelUnit.POSTING_PACKAGE,
      labelAvailableAt: LabelAvailableAt.PACK_CONFIRMED,
      labelFormats: [LabelFormat.PDF, LabelFormat.PNG],
      asyncLabels: true,
    });
    expect(capabilities.labelFormats).toContain(LabelFormat.PDF);
  });
});

describe('статусы', () => {
  it('содержит внутренние статусы заказа и статусы этикетки грузоместа', () => {
    // INV-12: единственный источник статусов — packages/shared.
    expect(Object.keys(OrderStatus)).toHaveLength(13);
    expect(Object.keys(PackageLabelStatus)).toEqual([
      'NOT_REQUESTED',
      'PENDING',
      'READY',
      'FAILED',
    ]);
    expect(Object.values(MarketplaceCode)).toEqual(['ozon', 'wb', 'ym']);
  });
});
