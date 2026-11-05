import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AUTH, PATH, createOrder, newApp, post, shipOrder, validateResponse } from './helpers.ts';
import type { Json } from './helpers.ts';

let app: FastifyInstance;
beforeEach(() => {
  app = newApp();
});
afterEach(async () => {
  await app.close();
});

const VALID_BODIES: Record<string, unknown> = {
  [PATH.list]: { limit: 10 },
  [PATH.get]: { posting_number: '10000001-0001-1' },
  [PATH.ship]: { posting_number: '10000001-0001-1', packages: [{ products: [{ product_id: 1000000001, quantity: 1 }] }] },
  [PATH.labelCreate]: { posting_numbers: ['10000001-0001-1'] },
  [PATH.labelGet]: { task_id: 5000000001 },
};

async function state() {
  return (await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>();
}

describe('авторизация методов Ozon (Client-Id и Api-Key непустые)', () => {
  const variants: [string, Record<string, string>][] = [
    ['без заголовков', {}],
    ['нет Api-Key', { 'client-id': 'test-client' }],
    ['нет Client-Id', { 'api-key': 'test-key' }],
    ['пустой Client-Id', { 'client-id': '', 'api-key': 'test-key' }],
    ['пустой Api-Key', { 'client-id': 'test-client', 'api-key': '' }],
    ['Api-Key из пробелов', { 'client-id': 'test-client', 'api-key': '   ' }],
  ];

  for (const path of Object.values(PATH)) {
    for (const [name, headers] of variants) {
      it(`${path}: ${name} -> 403 rpcStatus`, async () => {
        const res = await post(app, path, VALID_BODIES[path], headers);
        expect(res.status).toBe(403);
        expect(validateResponse(path, 403, res.body)).toEqual([]);
      });
    }
  }

  it('отказ по ключам не меняет состояние', async () => {
    const order = await createOrder(app);
    const before = await state();
    const res = await post(app, PATH.ship, { posting_number: order.postingNumber, packages: [{ products: [{ product_id: 1, quantity: 1 }] }] }, {});
    expect(res.status).toBe(403);
    expect(await state()).toEqual(before);
  });

  it('admin и выдача файлов не требуют ключей', async () => {
    expect((await app.inject({ method: 'GET', url: '/admin/state' })).statusCode).toBe(200);
    const order = await createOrder(app);
    await shipOrder(app, order);
    const create = await post(app, PATH.labelCreate, { posting_numbers: [order.postingNumber] });
    const file = await app.inject({ method: 'GET', url: `/files/labels/${create.body.tasks[0].task_id}.pdf` });
    expect(file.statusCode).toBe(200);
  });
});

describe('этикетка для отправления не в awaiting_deliver (допущение стенда 2)', () => {
  it('awaiting_packaging -> 400 rpcStatus, задание не создаётся', async () => {
    const order = await createOrder(app);
    const res = await post(app, PATH.labelCreate, { posting_numbers: [order.postingNumber] });
    expect(res.status).toBe(400);
    expect(validateResponse(PATH.labelCreate, 400, res.body)).toEqual([]);
    expect(res.body.message).toEqual(expect.any(String));
    expect((await state()).labelTasks).toEqual([]);
  });

  it('пакет с одним неготовым отправлением отклоняется целиком', async () => {
    const packed = await createOrder(app);
    const fresh = await createOrder(app);
    await shipOrder(app, packed);
    const res = await post(app, PATH.labelCreate, { posting_numbers: [packed.postingNumber, fresh.postingNumber] });
    expect(res.status).toBe(400);
    expect((await state()).labelTasks).toEqual([]);
  });

  it('несуществующее отправление -> 404 rpcStatus', async () => {
    const res = await post(app, PATH.labelCreate, { posting_numbers: ['99999999-0001-1'] });
    expect(res.status).toBe(404);
    expect(validateResponse(PATH.labelCreate, 404, res.body)).toEqual([]);
  });

  it('несколько отправлений -> по одному заданию big_label на каждое (допущение стенда 3)', async () => {
    const a = await createOrder(app);
    const b = await createOrder(app);
    await shipOrder(app, a);
    await shipOrder(app, b);
    const res = await post(app, PATH.labelCreate, { posting_numbers: [a.postingNumber, b.postingNumber] });
    expect(res.status).toBe(200);
    expect(res.body.tasks).toHaveLength(2);
    expect(new Set(res.body.tasks.map((t: Json) => t.task_id)).size).toBe(2);
    expect(res.body.tasks.every((t: Json) => t.task_type === 'big_label')).toBe(true);
    const get = await post(app, PATH.labelGet, { task_id: res.body.tasks[1].task_id });
    expect(get.body.status).toMatchObject({ code: 'completed', postings_count: 1, printed_postings_count: 1 });
  });
});

describe('ошибки запросов (rpcStatus по схеме)', () => {
  const cases: [string, string, unknown, number][] = [
    ['get без posting_number', PATH.get, {}, 400],
    ['get: posting_number не строка', PATH.get, { posting_number: 5 }, 400],
    ['get: неизвестное отправление', PATH.get, { posting_number: '99999999-0001-1' }, 404],
    ['ship без packages', PATH.ship, { posting_number: '10000001-0001-1' }, 400],
    ['ship: product_id строкой', PATH.ship, { posting_number: 'x', packages: [{ products: [{ product_id: '1', quantity: 1 }] }] }, 400],
    ['ship: неизвестное отправление', PATH.ship, VALID_BODIES[PATH.ship], 404],
    ['list: limit больше 100', PATH.list, { limit: 101 }, 400],
    ['list: limit 0', PATH.list, { limit: 0 }, 400],
    ['list: неизвестный sort_dir', PATH.list, { sort_dir: 'sideways' }, 400],
    ['list: cutoff вместе с delivering_date', PATH.list, { filter: { cutoff_from: '2026-01-01T00:00:00Z', delivering_date_from: '2026-01-01T00:00:00Z' } }, 400],
    ['label create: пустой список', PATH.labelCreate, { posting_numbers: [] }, 400],
    ['label create: больше 1000', PATH.labelCreate, { posting_numbers: Array.from({ length: 1001 }, (_, i) => `n${i}`) }, 400],
    ['label create: без posting_numbers', PATH.labelCreate, {}, 400],
    ['label get: task_id строкой', PATH.labelGet, { task_id: '5000000001' }, 400],
    ['label get: без task_id', PATH.labelGet, {}, 400],
    ['label get: неизвестное задание', PATH.labelGet, { task_id: 123 }, 404],
  ];

  for (const [name, path, body, status] of cases) {
    it(`${name} -> ${status}`, async () => {
      const res = await post(app, path, body);
      expect(res.status).toBe(status);
      expect(validateResponse(path, status, res.body)).toEqual([]);
      expect(res.body.message).toEqual(expect.any(String));
    });
  }

  it('невалидный запрос не создаёт заказов и заданий', async () => {
    await post(app, PATH.labelCreate, {});
    await post(app, PATH.ship, {});
    expect(await state()).toEqual({ orders: [], labelTasks: [] });
  });
});

describe('GET /files/labels/{taskId}.pdf', () => {
  for (const name of ['999.pdf', 'abc.pdf', '5000000001', '5000000001.png']) {
    it(`${name} -> 404`, async () => {
      expect((await app.inject({ method: 'GET', url: `/files/labels/${name}` })).statusCode).toBe(404);
    });
  }
});
