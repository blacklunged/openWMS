#!/usr/bin/env node
// Сохраняет OpenAPI/Swagger-файлы, которые страница документации сама загружает в браузере.
// Делает то же, что вы вручную через DevTools → Network: открывает публичную страницу обычным
// Chromium и сохраняет подходящие ответы. Ничего не обходит: User-Agent не подменяется, прокси и
// stealth нет, после ответа 403/429/498 скрипт останавливается и повторов не делает.
//
// Использование:
//   node fetch-specs-browser.mjs <ozon|wb|ym> <url страницы документации> [--out <каталог>] [--match <regexp>] [--headed]
// Результат: <out>/<имя>.json|yaml и <out>/<имя>.meta.json (URL, дата, HTTP-статус, SHA-256).
// По умолчанию out = docs/api-refs/_specs/<площадка> (относительно корня репозитория).
// Коды выхода: 0 — сохранён хотя бы один файл; 1 — ничего не найдено; 2 — ошибка запуска; 3 — сайт блокирует.

import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BLOCKED = new Set([403, 429, 498]);
const PLATFORMS = new Set(['ozon', 'wb', 'ym']);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function parseArgs(argv) {
  const args = { headed: false, match: /openapi|swagger|\.ya?ml(\?|$)|\.json(\?|$)/i };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--out') args.out = argv[++i];
    else if (a === '--match') args.match = new RegExp(argv[++i], 'i');
    else if (a === '--headed') args.headed = true;
    else rest.push(a);
  }
  [args.platform, args.url] = rest;
  return args;
}

// Похоже ли тело на OpenAPI/Swagger: JSON с ключом openapi/swagger либо YAML, начинающийся с него.
function detectSpec(text) {
  const head = text.slice(0, 4000);
  if (/^\s*\{/.test(head) && /"(openapi|swagger)"\s*:/.test(head)) return 'json';
  if (/^\s*(openapi|swagger)\s*:/m.test(head)) return 'yaml';
  return null;
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const slug = (u) => (new URL(u).pathname.split('/').filter(Boolean).slice(-2).join('-') || 'spec')
  .replace(/\.(json|ya?ml)$/i, '').replace(/[^a-z0-9._-]+/gi, '-').slice(0, 80);

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!PLATFORMS.has(args.platform) || !args.url) {
    console.error('Использование: node fetch-specs-browser.mjs <ozon|wb|ym> <url> [--out dir] [--match regexp] [--headed]');
    process.exit(2);
  }
  const outDir = path.resolve(args.out ?? path.join(root, 'docs', 'api-refs', '_specs', args.platform));

  const browser = await chromium.launch({ headless: !args.headed });
  const context = await browser.newContext({ locale: 'ru-RU' });
  const page = await context.newPage();

  const candidates = new Map(); // url -> response
  let blocked = null;

  page.on('response', (res) => {
    const status = res.status();
    if (BLOCKED.has(status) && !blocked) blocked = { url: res.url(), status };
    if (status !== 200) return;
    const type = res.request().resourceType();
    if (!['xhr', 'fetch', 'document', 'other'].includes(type)) return;
    if (args.match.test(res.url())) candidates.set(res.url(), res);
  });

  let navStatus = null;
  try {
    const nav = await page.goto(args.url, { waitUntil: 'networkidle', timeout: 60_000 });
    navStatus = nav ? nav.status() : null;
  } catch (e) {
    if (!blocked) console.error(`Не удалось открыть страницу: ${e.message}`);
  }

  if (blocked || (navStatus && BLOCKED.has(navStatus))) {
    const b = blocked ?? { url: args.url, status: navStatus };
    console.error(`Сайт отвечает HTTP ${b.status} (${b.url}). Скрипт не обходит блокировки: остановлено.`);
    console.error('Скачайте файл вручную через DevTools → Network или сохраните страницу и положите файл в _specs/.');
    await browser.close();
    process.exit(3);
  }

  // Ссылки «скачать / openapi / swagger» на самой странице: берём тем же контекстом, один запрос на ссылку.
  const links = await page.$$eval('a[href]', (as) => as.map((a) => ({ href: a.href, text: (a.textContent || '').trim() })));
  for (const l of links) {
    if (/openapi|swagger|\.ya?ml(\?|$)|\.json(\?|$)|скачать|download/i.test(`${l.href} ${l.text}`) && /^https?:/.test(l.href)) {
      try {
        const r = await context.request.get(l.href, { timeout: 30_000 });
        if (BLOCKED.has(r.status())) { console.error(`HTTP ${r.status()} на ${l.href}: пропускаю, не повторяю.`); continue; }
        if (r.ok()) candidates.set(l.href, r);
      } catch { /* ссылка не файл — пропускаем */ }
      await new Promise((r) => setTimeout(r, 2000)); // не частить
    }
  }

  await mkdir(outDir, { recursive: true });
  const used = new Set();
  let saved = 0;
  for (const [url, res] of candidates) {
    let body;
    try { body = await res.body(); } catch { continue; }
    const text = body.toString('utf8');
    const kind = detectSpec(text);
    if (!kind) continue;
    const hash = sha256(body);
    if (used.has(hash)) continue;
    used.add(hash);
    const name = `${slug(url)}-${hash.slice(0, 8)}`;
    await writeFile(path.join(outDir, `${name}.${kind}`), body);
    await writeFile(path.join(outDir, `${name}.meta.json`), JSON.stringify({
      platform: args.platform,
      sourcePage: args.url,
      url,
      fetchedAt: new Date().toISOString(),
      httpStatus: typeof res.status === 'function' ? res.status() : null,
      sha256: hash,
      bytes: body.length,
      sourceType: 'официальная страница, сохранено скриптом (проверьте лицензию и условия использования)',
    }, null, 2) + '\n');
    console.log(`сохранён: ${name}.${kind} (${body.length} байт, sha256 ${hash.slice(0, 12)}…) ← ${url}`);
    saved++;
  }

  await browser.close();
  if (!saved) {
    console.error('Файлов спецификации не найдено. Попробуйте --headed и --match, или сохраните файл вручную.');
    process.exit(1);
  }
}

main().catch((e) => { console.error(e.message); process.exit(2); });
