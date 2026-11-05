import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { PATH, SAMPLE_ORDER, createOrder, newApp, post, shipOrder, validateRequest, validateResponse } from './helpers.ts';
import type { Json } from './helpers.ts';

let app: FastifyInstance;
beforeEach(() => {
  app = newApp();
});
afterEach(async () => {
  await app.close();
});

const numbers = (body: Json): string[] => body.postings.map((p: Json) => p.posting_number as string);

describe('POST /v4/posting/fbs/unfulfilled/list', () => {
  it('без filter.statuses отдаёт awaiting_packaging и awaiting_deliver (допущение стенда 9)', async () => {
    const a = await createOrder(app);
    const b = await createOrder(app);
    await shipOrder(app, b);
    const res = await post(app, PATH.list, { limit: 100 });
    expect(validateResponse(PATH.list, 200, res.body)).toEqual([]);
    expect(res.body.count).toBe(2);
    expect(new Map(res.body.postings.map((p: Json) => [p.posting_number, p.status]))).toEqual(
      new Map([
        [a.postingNumber, 'awaiting_packaging'],
        [b.postingNumber, 'awaiting_deliver'],
      ]),
    );
  });

  it('фильтр statuses', async () => {
    const a = await createOrder(app);
    const b = await createOrder(app);
    await shipOrder(app, b);
    const packaging = await post(app, PATH.list, { filter: { statuses: ['awaiting_packaging'] } });
    const deliver = await post(app, PATH.list, { filter: { statuses: ['awaiting_deliver'] } });
    expect(numbers(packaging.body)).toEqual([a.postingNumber]);
    expect(numbers(deliver.body)).toEqual([b.postingNumber]);
  });

  it('sort_dir принимается в обоих регистрах (допущение стенда 4); сортировка по cutoff', async () => {
    const late = await createOrder(app, { cutoff: '2026-01-05T09:00:00Z' });
    const early = await createOrder(app, { cutoff: '2026-01-02T09:00:00Z' });
    for (const dir of ['asc', 'ASC']) {
      expect(numbers((await post(app, PATH.list, { sort_dir: dir })).body)).toEqual([early.postingNumber, late.postingNumber]);
    }
    for (const dir of ['desc', 'DESC']) {
      const body = (await post(app, PATH.list, { sort_dir: dir })).body;
      expect(numbers(body)).toEqual([late.postingNumber, early.postingNumber]);
    }
    expect(validateRequest(PATH.list, { sort_dir: 'DESC' })).toEqual([]);
  });

  it('фильтры cutoff_from/cutoff_to и warehouse_ids', async () => {
    const a = await createOrder(app, { cutoff: '2026-01-02T09:00:00Z' });
    const b = await createOrder(app, { cutoff: '2026-01-10T09:00:00Z', warehouse: { id: 1000000002, name: 'Второй тестовый склад' } });
    const cutoffOnly = await post(app, PATH.list, { filter: { cutoff_from: '2026-01-05T00:00:00Z', cutoff_to: '2026-01-31T00:00:00Z' } });
    expect(numbers(cutoffOnly.body)).toEqual([b.postingNumber]);
    const byWarehouse = await post(app, PATH.list, { filter: { warehouse_ids: ['1000000001'] } });
    expect(numbers(byWarehouse.body)).toEqual([a.postingNumber]);
  });

  it('пагинация по cursor: has_next и пустой cursor на последней странице, без повторов', async () => {
    const created: string[] = [];
    for (let i = 0; i < 3; i += 1) created.push((await createOrder(app, { cutoff: `2026-01-0${i + 2}T09:00:00Z` })).postingNumber);

    const p1 = await post(app, PATH.list, { limit: 2 });
    expect(validateResponse(PATH.list, 200, p1.body)).toEqual([]);
    expect(p1.body.has_next).toBe(true);
    expect(p1.body.cursor).not.toBe('');
    expect(numbers(p1.body)).toEqual(created.slice(0, 2));

    const p2 = await post(app, PATH.list, { limit: 2, cursor: p1.body.cursor });
    expect(p2.body.has_next).toBe(false);
    expect(p2.body.cursor).toBe('');
    expect(numbers(p2.body)).toEqual(created.slice(2));
  });

  it('некорректный cursor -> 400', async () => {
    expect((await post(app, PATH.list, { cursor: 'не-курсор' })).status).toBe(400);
  });
});

describe('POST /v3/posting/fbs/get: согласованность с list', () => {
  it('продукты и склад в get совпадают с list (offer_id, sku, quantity)', async () => {
    const order = await createOrder(app, { lines: [{ offer_id: 'TEST-SKU-001', quantity: 2 }, { offer_id: 'TEST-SKU-002', quantity: 1, name: 'Тестовый товар', price: 250 }] });
    const list = await post(app, PATH.list, {});
    const get = await post(app, PATH.get, { posting_number: order.postingNumber });
    expect(validateResponse(PATH.get, 200, get.body)).toEqual([]);
    const pick = (ps: Json[]) => ps.map((p) => [p.offer_id, p.sku, p.quantity]);
    expect(pick(get.body.result.products)).toEqual(pick(list.body.postings[0].products));
    expect(get.body.result.delivery_method.warehouse_id).toBe(SAMPLE_ORDER.warehouse.id);
    expect(get.body.result.shipment_date).toBe('2026-01-02T09:00:00.000Z');
  });
});

describe('admin API', () => {
  it('POST /admin/orders: 201 и данные созданного заказа', async () => {
    const res = await app.inject({ method: 'POST', url: '/admin/orders', payload: SAMPLE_ORDER });
    expect(res.statusCode).toBe(201);
    expect(res.json<Json>()).toMatchObject({ postingNumber: '10000001-0001-1', status: 'NEW', cutoff: '2026-01-02T09:00:00.000Z' });
  });

  const bad: [string, unknown][] = [
    ['без lines', { ...SAMPLE_ORDER, lines: undefined }],
    ['пустой lines', { ...SAMPLE_ORDER, lines: [] }],
    ['quantity 0', { ...SAMPLE_ORDER, lines: [{ offer_id: 'TEST-SKU-001', quantity: 0 }] }],
    ['пустой offer_id', { ...SAMPLE_ORDER, lines: [{ offer_id: '', quantity: 1 }] }],
    ['некорректный cutoff', { ...SAMPLE_ORDER, cutoff: 'не дата' }],
    ['без warehouse', { cutoff: SAMPLE_ORDER.cutoff, lines: SAMPLE_ORDER.lines }],
  ];
  for (const [name, payload] of bad) {
    it(`отклоняет: ${name} -> 400, заказ не создаётся`, async () => {
      const res = await app.inject({ method: 'POST', url: '/admin/orders', payload: payload as object });
      expect(res.statusCode).toBe(400);
      expect((await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>().orders).toEqual([]);
    });
  }

  it('GET /admin/state отражает заказы и задания', async () => {
    const order = await createOrder(app);
    await shipOrder(app, order);
    await post(app, PATH.labelCreate, { posting_numbers: [order.postingNumber] });
    const st = (await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>();
    expect(st.orders).toHaveLength(1);
    expect(st.orders[0].status).toBe('PACKED');
    expect(st.labelTasks).toHaveLength(1);
  });

  it('повторный reset безопасен', async () => {
    expect((await app.inject({ method: 'POST', url: '/admin/reset' })).statusCode).toBe(200);
    expect((await app.inject({ method: 'POST', url: '/admin/reset' })).statusCode).toBe(200);
  });
});
