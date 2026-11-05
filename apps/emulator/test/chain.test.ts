import { PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';
import type { FastifyInstance } from 'fastify';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PATH, createOrder, newApp, post, shipOrder, validateRequest, validateResponse } from './helpers.ts';
import type { Json } from './helpers.ts';

// INV-02: часы управляемые — реальное время в тестах не участвует.
const FIXED_NOW = '2026-01-01T10:00:00.000Z';

let app: FastifyInstance;
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); // только Date: таймеры нужны Fastify
  vi.setSystemTime(new Date(FIXED_NOW));
  app = newApp();
});
afterEach(async () => {
  await app.close();
  vi.useRealTimers();
});

async function call(path: (typeof PATH)[keyof typeof PATH], body: unknown) {
  expect(validateRequest(path, body), `запрос ${path} не соответствует схеме Ozon`).toEqual([]);
  return post(app, path, body);
}

describe('сквозная цепочка: заказ -> list -> get -> ship -> label create -> label get -> PDF', () => {
  it('проходит все шаги, ответы соответствуют схемам Ozon', async () => {
    const order = await createOrder(app);
    const pn: string = order.postingNumber;
    expect(pn).toMatch(/^\d{8}-\d{4}-1$/);

    // list
    const list = await call(PATH.list, { limit: 100, sort_dir: 'ASC', filter: { statuses: ['awaiting_packaging'] } });
    expect(list.status).toBe(200);
    expect(validateResponse(PATH.list, 200, list.body)).toEqual([]);
    expect(list.body.postings).toHaveLength(1);
    expect(list.body.postings[0]).toMatchObject({ posting_number: pn, status: 'awaiting_packaging', in_process_at: FIXED_NOW });
    expect(list.body.postings[0].products[0]).toMatchObject({ offer_id: 'TEST-SKU-001', quantity: 2 });

    // get
    const get = await call(PATH.get, { posting_number: pn });
    expect(get.status).toBe(200);
    expect(validateResponse(PATH.get, 200, get.body)).toEqual([]);
    expect(get.body.result).toMatchObject({ posting_number: pn, status: 'awaiting_packaging' });

    // ship (product_id — Ozon SKU, допущение стенда 6)
    const sku = get.body.result.products[0].sku;
    const ship = await call(PATH.ship, { posting_number: pn, packages: [{ products: [{ product_id: sku, quantity: 2 }] }] });
    expect(ship.status).toBe(200);
    expect(validateResponse(PATH.ship, 200, ship.body)).toEqual([]);
    expect(ship.body.result).toEqual([pn]);

    const afterShip = await call(PATH.get, { posting_number: pn });
    expect(afterShip.body.result.status).toBe('awaiting_deliver');
    expect(validateResponse(PATH.get, 200, afterShip.body)).toEqual([]);

    // label create
    const create = await call(PATH.labelCreate, { posting_numbers: [pn] });
    expect(create.status).toBe(200);
    expect(validateResponse(PATH.labelCreate, 200, create.body)).toEqual([]);
    expect(create.body.tasks).toEqual([{ task_id: expect.any(Number), task_type: 'big_label' }]);
    const taskId: number = create.body.tasks[0].task_id;

    // label get
    const labelGet = await call(PATH.labelGet, { task_id: taskId });
    expect(labelGet.status).toBe(200);
    expect(validateResponse(PATH.labelGet, 200, labelGet.body)).toEqual([]);
    expect(labelGet.body.status.code).toBe('completed');
    expect(labelGet.body.file_url).toMatch(new RegExp(`/files/labels/${taskId}\\.pdf$`));

    // скачивание PDF по file_url без авторизации (допущение стенда 5)
    const url = new URL(labelGet.body.file_url as string);
    const file = await app.inject({ method: 'GET', url: url.pathname });
    expect(file.statusCode).toBe(200);
    expect(file.headers['content-type']).toContain('application/pdf');
    const bytes = file.rawPayload;
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes.subarray(0, 4).toString('latin1')).toBe('%PDF');
  });

  it('PDF этикетки: размер 120x75 мм, пометка INV-13 в метаданных, Code128-изображение, без лишних страниц', async () => {
    const order = await createOrder(app);
    await shipOrder(app, order);
    const create = await post(app, PATH.labelCreate, { posting_numbers: [order.postingNumber] });
    const file = await app.inject({ method: 'GET', url: `/files/labels/${create.body.tasks[0].task_id}.pdf` });

    const pdf = await PDFDocument.load(file.rawPayload);
    // Текст в потоке закодирован глифами, поэтому пометка проверяется по метаданным (Title/Subject).
    expect(pdf.getSubject()).toContain('ЭМУЛЯТОР — НЕ ДЛЯ ОТПРАВКИ');
    expect(pdf.getTitle()).toContain('ЭМУЛЯТОР — НЕ ДЛЯ ОТПРАВКИ');
    expect(pdf.getTitle()).toContain('Ozon-like');

    expect(pdf.getPageCount()).toBe(1);
    const { width, height } = pdf.getPage(0).getSize();
    expect(width).toBeCloseTo((120 * 72) / 25.4, 1);
    expect(height).toBeCloseTo((75 * 72) / 25.4, 1);

    // Штрихкод встроен как растровое изображение (bwip-js, Code128).
    const images = pdf.context
      .enumerateIndirectObjects()
      .filter(([, obj]) => obj instanceof PDFRawStream && obj.dict.get(PDFName.of('Subtype')) === PDFName.of('Image'));
    expect(images.length).toBeGreaterThanOrEqual(1);

    // Дата создания PDF берётся из управляемых часов.
    expect(pdf.getCreationDate()?.toISOString()).toBe(FIXED_NOW);
  });

  it('ШК грузоместа уникален для разных заказов и не EAN-13 (INV-16)', async () => {
    const a = await createOrder(app);
    const b = await createOrder(app);
    expect(a.packageBarcode).not.toBe(b.packageBarcode);
    expect(a.packageBarcode).toMatch(/^EMUOZ/);
    expect(a.packageBarcode).not.toMatch(/^\d{13}$/);
  });

  it('один SKU для одного offer_id в разных заказах (допущение стенда 6)', async () => {
    const a = await createOrder(app);
    const b = await createOrder(app);
    const c = await createOrder(app, { lines: [{ offer_id: 'TEST-SKU-002', quantity: 1 }] });
    expect(a.lines[0].sku).toBe(b.lines[0].sku);
    expect(c.lines[0].sku).not.toBe(a.lines[0].sku);
  });

  it('ship с with.additional_data отдаёт additional_data по схеме', async () => {
    const order = await createOrder(app);
    const res = await call(PATH.ship, {
      posting_number: order.postingNumber,
      packages: [{ products: [{ product_id: order.lines[0].sku, quantity: 2 }] }],
      with: { additional_data: true },
    });
    expect(res.status).toBe(200);
    expect(validateResponse(PATH.ship, 200, res.body)).toEqual([]);
    expect(res.body.additional_data[0].posting_number).toBe(order.postingNumber);
  });
});

describe('идемпотентность и состояние', () => {
  it('повторный ship — без ошибки и без смены состояния', async () => {
    const order = await createOrder(app);
    const first = await shipOrder(app, order);
    const stateAfterFirst = (await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>();

    const second = await shipOrder(app, order);
    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect((await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>()).toEqual(stateAfterFirst);
  });

  it('admin/reset очищает заказы, задания и нумерацию', async () => {
    const order = await createOrder(app);
    await shipOrder(app, order);
    const create = await post(app, PATH.labelCreate, { posting_numbers: [order.postingNumber] });
    expect((await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>().orders).toHaveLength(1);

    const reset = await app.inject({ method: 'POST', url: '/admin/reset' });
    expect(reset.statusCode).toBe(200);
    expect((await app.inject({ method: 'GET', url: '/admin/state' })).json<Json>()).toEqual({ orders: [], labelTasks: [] });

    const list = await post(app, PATH.list, { limit: 10 });
    expect(list.body.postings).toEqual([]);
    expect((await post(app, PATH.get, { posting_number: order.postingNumber })).status).toBe(404);
    expect((await post(app, PATH.labelGet, { task_id: create.body.tasks[0].task_id })).status).toBe(404);
    expect((await app.inject({ method: 'GET', url: `/files/labels/${create.body.tasks[0].task_id}.pdf` })).statusCode).toBe(404);

    // нумерация начинается заново
    const again = await createOrder(app);
    expect(again.postingNumber).toBe(order.postingNumber);
  });
});
