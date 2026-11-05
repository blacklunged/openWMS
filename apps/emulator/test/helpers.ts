import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv } from 'ajv';
import type { ValidateFunction } from 'ajv';
import addFormatsModule from 'ajv-formats';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.ts';

// Типы ajv-formats при NodeNext видят модуль, а не функцию; в рантайме default — функция.
const addFormats = addFormatsModule as unknown as (ajv: Ajv) => void;

const here = dirname(fileURLToPath(import.meta.url));

export const AUTH = { 'client-id': 'test-client', 'api-key': 'test-key' } as const;

export const PATH = {
  list: '/v4/posting/fbs/unfulfilled/list',
  get: '/v3/posting/fbs/get',
  ship: '/v4/posting/fbs/ship',
  labelCreate: '/v3/posting/fbs/package-label/create',
  labelGet: '/v2/posting/fbs/package-label/get',
} as const;

export interface Json {
  [key: string]: any; // eslint-disable-line @typescript-eslint/no-explicit-any -- ответ произвольного JSON в тестах
}

export function newApp(): FastifyInstance {
  return buildApp();
}

export async function post(app: FastifyInstance, url: string, payload: unknown, headers: Record<string, string> = AUTH) {
  const res = await app.inject({ method: 'POST', url, payload: payload as object, headers });
  return { status: res.statusCode, body: res.json<Json>(), headers: res.headers };
}

export const SAMPLE_ORDER = {
  warehouse: { id: 1000000001, name: 'Тестовый склад' },
  cutoff: '2026-01-02T09:00:00Z',
  lines: [{ offer_id: 'TEST-SKU-001', quantity: 2 }],
};

export async function createOrder(app: FastifyInstance, override: Record<string, unknown> = {}) {
  const res = await app.inject({ method: 'POST', url: '/admin/orders', payload: { ...SAMPLE_ORDER, ...override } });
  if (res.statusCode !== 201) throw new Error(`admin/orders: ${res.statusCode} ${res.body}`);
  return res.json<Json>();
}

export async function shipOrder(app: FastifyInstance, order: Json) {
  return post(app, PATH.ship, {
    posting_number: order.postingNumber,
    packages: [{ products: order.lines.map((l: Json) => ({ product_id: l.sku, quantity: l.quantity })) }],
  });
}

// ---- валидация по вырезке снимка Ozon (test/fixtures/ozon-spec-cut.json) ----

interface Cut {
  paths: Record<string, { post: { requestBody: Json; responses: Record<string, Json> } }>;
  components: { schemas: Record<string, Json> };
}

const cut = JSON.parse(readFileSync(resolve(here, 'fixtures/ozon-spec-cut.json'), 'utf8')) as Cut;

/**
 * Известные ошибки формальной схемы снимка (допущение стенда 7). Вместо них подставляется корректный тип;
 * тест spec-cut фиксирует, что список отступлений не изменился.
 */
export const SPEC_DEVIATIONS: string[] = [];

function repair(node: unknown, path: string): void {
  if (Array.isArray(node)) {
    node.forEach((x, i) => repair(x, `${path}/${i}`));
    return;
  }
  if (node === null || typeof node !== 'object') return;
  const o = node as Json;
  if (o['type'] === 'array of strings') {
    o['type'] = 'array';
    o['items'] = { type: 'string' };
    SPEC_DEVIATIONS.push(`type "array of strings" -> array<string> | ${path}`);
  } else if (o['items'] !== undefined && o['type'] === undefined) {
    o['type'] = 'array';
    SPEC_DEVIATIONS.push(`нет type array у поля с items | ${path}`);
  }
  for (const [k, v] of Object.entries(o)) repair(v, `${path}/${k}`);
}
repair(cut.components.schemas, '');

/** Строгий вариант: у объектов с `properties` запрещены поля вне схемы — эмулятор не должен отдавать лишнего. */
function strictCopy<T>(node: T): T {
  if (Array.isArray(node)) return node.map((x) => strictCopy(x)) as T;
  if (node === null || typeof node !== 'object') return node;
  const out: Json = {};
  for (const [k, v] of Object.entries(node as Json)) out[k] = strictCopy(v);
  if (out['properties'] !== undefined && out['additionalProperties'] === undefined) out['additionalProperties'] = false;
  return out as T;
}

function makeAjv(strict: boolean): Ajv {
  const ajv = new Ajv({ strict: false, allErrors: true, validateFormats: true });
  addFormats(ajv);
  const schemas = strict ? strictCopy(cut.components.schemas) : cut.components.schemas;
  ajv.addSchema({ $id: 'spec', components: { schemas } });
  return ajv;
}

const lenient = makeAjv(false);
const strictAjv = makeAjv(true);
const cache = new Map<string, ValidateFunction>();

function schemaRef(node: Json | undefined): string {
  const ref = node?.['content']?.['application/json']?.['schema']?.['$ref'] as string | undefined;
  if (!ref) throw new Error('в вырезке нет $ref схемы');
  return ref.replace('#/components/schemas/', '');
}

function compile(name: string, strict: boolean): ValidateFunction {
  const key = `${strict}:${name}`;
  let fn = cache.get(key);
  if (!fn) {
    fn = (strict ? strictAjv : lenient).compile({ $ref: `spec#/components/schemas/${name}` });
    cache.set(key, fn);
  }
  return fn;
}

export function validateRequest(path: string, body: unknown): string[] {
  const fn = compile(schemaRef(cut.paths[path]?.post.requestBody), false);
  return fn(body) ? [] : (fn.errors ?? []).map((e) => `${e.instancePath} ${e.message ?? ''}`);
}

/** Ответ проверяется строго: обязательные поля, типы, enum и отсутствие полей вне схемы. */
export function validateResponse(path: string, status: number, body: unknown): string[] {
  const fn = compile(schemaRef(cut.paths[path]?.post.responses[String(status)] ?? cut.paths[path]?.post.responses['default']), true);
  return fn(body) ? [] : (fn.errors ?? []).map((e) => `${e.instancePath} ${e.message ?? ''}`);
}

export function cutPaths(): string[] {
  return Object.keys(cut.paths);
}

export function cutSchemaNames(): string[] {
  return Object.keys(cut.components.schemas);
}

export function cutSchema(name: string): Json {
  return cut.components.schemas[name] as Json;
}
