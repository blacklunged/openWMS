// Вырезка схем Ozon для контрактных тестов эмулятора (002-C).
// Использование: node test/scripts/cut-ozon-spec.mjs [путь к swagger.json] [выходной файл]
// Берёт только пять путей v0 и транзитивно достижимые $ref-схемы; поля `example`/`examples` отбрасываются.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(process.argv[2] ?? resolve(here, '../../../../docs/api-refs/_specs/ozon/swagger.json'));
const out = resolve(process.argv[3] ?? resolve(here, '../fixtures/ozon-spec-cut.json'));

const PATHS = [
  '/v4/posting/fbs/unfulfilled/list',
  '/v3/posting/fbs/get',
  '/v4/posting/fbs/ship',
  '/v3/posting/fbs/package-label/create',
  '/v2/posting/fbs/package-label/get',
];

const raw = readFileSync(src);
const spec = JSON.parse(raw.toString('utf8'));
const schemas = spec.components?.schemas ?? {};

const strip = (v) => {
  if (Array.isArray(v)) return v.map(strip);
  if (v && typeof v === 'object') {
    return Object.fromEntries(Object.entries(v).filter(([k]) => k !== 'example' && k !== 'examples').map(([k, x]) => [k, strip(x)]));
  }
  return v;
};

const refs = (v, acc) => {
  if (Array.isArray(v)) v.forEach((x) => refs(x, acc));
  else if (v && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      if (k === '$ref' && typeof x === 'string') acc.add(x.replace('#/components/schemas/', ''));
      else refs(x, acc);
    }
  }
};

const paths = {};
const queue = new Set();
for (const p of PATHS) {
  const post = spec.paths[p]?.post;
  if (!post) throw new Error(`Путь не найден в снимке: ${p}`);
  paths[p] = { post: strip({ requestBody: post.requestBody, responses: post.responses }) };
  refs(paths[p], queue);
}

const cut = {};
const todo = [...queue];
while (todo.length > 0) {
  const name = todo.pop();
  if (cut[name]) continue;
  if (!schemas[name]) throw new Error(`Схема не найдена: ${name}`);
  cut[name] = strip(schemas[name]);
  const found = new Set();
  refs(cut[name], found);
  found.forEach((n) => !cut[n] && todo.push(n));
}

const sorted = Object.fromEntries(Object.keys(cut).sort().map((k) => [k, cut[k]]));
const result = {
  'x-source': { file: 'docs/api-refs/_specs/ozon/swagger.json', sha256: createHash('sha256').update(raw).digest('hex'), info_version: spec.info?.version },
  paths,
  components: { schemas: sorted },
};
writeFileSync(out, JSON.stringify(result, null, 1) + '\n');
console.log(`schemas=${Object.keys(sorted).length} sha256=${result['x-source'].sha256} out=${out}`);
