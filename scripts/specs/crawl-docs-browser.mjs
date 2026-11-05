#!/usr/bin/env node
// Обходит публичные страницы документации API (Ozon, Wildberries) обычным Chromium и сохраняет
// каждую страницу как Markdown. Это сырой материал для api-researcher, а не готовая выжимка:
// выжимки по формату docs/api-refs/README.md пишутся по этим файлам.
//
// Что скрипт НЕ делает: не подменяет User-Agent, не использует прокси и stealth, не обходит
// капчу/антибот. Соблюдает robots.txt (запрещённые пути пропускает), делает паузу между
// страницами, ходит последовательно. Ответ 403/429/498 — остановка с кодом 3, без повторов.
//
// Использование:
//   node crawl-docs-browser.mjs <ozon|wb> <стартовый URL> [--prefix <путь>] [--max <N>]
//        [--delay <мс>] [--out <каталог>] [--headed] [--dry-run]
//   --prefix  обходить только ссылки, чей путь начинается с этого префикса
//             (по умолчанию — каталог стартового URL)
//   --max     максимум страниц (по умолчанию 200)
//   --delay   пауза между страницами, мс (по умолчанию 2000, минимум 1000)
//   --dry-run только собрать и напечатать список страниц, ничего не сохраняя
// Результат: <out>/<путь-страницы>.md (в шапке — URL, дата, SHA-256 текста) и <out>/INDEX.json.
// По умолчанию out = docs/api-refs/_docs/<площадка> (вне git, см. .gitignore).
// Коды выхода: 0 — сохранена хотя бы одна страница; 1 — ничего не сохранено; 2 — ошибка запуска;
// 3 — сайт блокирует.

import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BLOCKED = new Set([403, 429, 498]);
const PLATFORMS = new Set(['ozon', 'wb']);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (s) => createHash('sha256').update(s).digest('hex');

function parseArgs(argv) {
  const args = { headed: false, dryRun: false, max: 200, delay: 2000 };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--prefix') args.prefix = argv[++i];
    else if (a === '--max') args.max = Number(argv[++i]);
    else if (a === '--delay') args.delay = Number(argv[++i]);
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--headed') args.headed = true;
    else if (a === '--dry-run') args.dryRun = true;
    else rest.push(a);
  }
  [args.platform, args.url] = rest;
  return args;
}

// Минимальный разбор robots.txt: правила Disallow для User-agent: * (Allow учитывается как исключение).
async function loadRobots(origin) {
  const rules = { disallow: [], allow: [] };
  try {
    const res = await fetch(`${origin}/robots.txt`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) return rules;
    let applies = false;
    for (const raw of (await res.text()).split(/\r?\n/)) {
      const line = raw.replace(/#.*/, '').trim();
      const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
      if (!m) continue;
      const key = m[1].toLowerCase();
      if (key === 'user-agent') applies = m[2].trim() === '*';
      else if (applies && key === 'disallow' && m[2]) rules.disallow.push(m[2].trim());
      else if (applies && key === 'allow' && m[2]) rules.allow.push(m[2].trim());
    }
  } catch { /* robots.txt недоступен — ограничений нет */ }
  return rules;
}

function allowedByRobots(rules, pathname) {
  const longest = (list) => list.filter((p) => pathname.startsWith(p)).reduce((n, p) => Math.max(n, p.length), -1);
  const d = longest(rules.disallow);
  return d === -1 || longest(rules.allow) >= d;
}

// Выполняется в браузере: превращает основную область страницы в Markdown.
function extractMarkdown() {
  const root = document.querySelector('main, article, [role="main"]') ?? document.body;
  const skip = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'NAV', 'HEADER', 'FOOTER', 'ASIDE', 'SVG', 'BUTTON', 'FORM']);
  const clean = (s) => s.replace(/\s+/g, ' ').trim();
  const cell = (el) => clean(el.textContent).replace(/\|/g, '\\|');

  function table(el) {
    const rows = [...el.querySelectorAll('tr')].map((tr) => [...tr.children].map(cell));
    if (!rows.length) return '';
    const width = Math.max(...rows.map((r) => r.length));
    const pad = (r) => [...r, ...Array(width - r.length).fill('')];
    const [head, ...body] = rows.map(pad);
    return ['| ' + head.join(' | ') + ' |', '|' + ' --- |'.repeat(width), ...body.map((r) => '| ' + r.join(' | ') + ' |')].join('\n');
  }

  function walk(node, depth = 0) {
    if (node.nodeType === Node.TEXT_NODE) return clean(node.textContent) ? node.textContent.replace(/\s+/g, ' ') : '';
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const tag = node.tagName.toUpperCase();
    if (skip.has(tag) || node.getAttribute('aria-hidden') === 'true') return '';
    const kids = () => [...node.childNodes].map((c) => walk(c, depth)).join('');
    if (/^H[1-6]$/.test(tag)) return `\n\n${'#'.repeat(Number(tag[1]))} ${clean(node.textContent)}\n\n`;
    if (tag === 'P') return `\n\n${kids().trim()}\n\n`;
    if (tag === 'BR') return '\n';
    if (tag === 'PRE') return `\n\n\`\`\`\n${node.textContent.replace(/\n+$/, '')}\n\`\`\`\n\n`;
    if (tag === 'CODE') return '`' + node.textContent.trim() + '`';
    if (tag === 'STRONG' || tag === 'B') return `**${kids().trim()}**`;
    if (tag === 'A') { const t = kids().trim(); const h = node.href; return t && h && !h.startsWith('javascript') ? `[${t}](${h})` : t; }
    if (tag === 'TABLE') return `\n\n${table(node)}\n\n`;
    if (tag === 'UL' || tag === 'OL') {
      return '\n' + [...node.children].filter((c) => c.tagName === 'LI').map((li, i) =>
        `${'  '.repeat(depth)}${tag === 'OL' ? `${i + 1}.` : '-'} ${[...li.childNodes].map((c) => walk(c, depth + 1)).join('').trim()}`).join('\n') + '\n';
    }
    if (tag === 'DIV' || tag === 'SECTION' || tag === 'LI') return `\n${kids()}\n`;
    return kids();
  }

  const title = document.querySelector('h1')?.textContent.trim() || document.title;
  const md = walk(root).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  const links = [...root.querySelectorAll('a[href]')].map((a) => a.href);
  const navLinks = [...document.querySelectorAll('nav a[href], aside a[href]')].map((a) => a.href);
  return { title, md, links: [...links, ...navLinks] };
}

const fileFor = (outDir, url) => {
  const u = new URL(url);
  const name = (u.pathname.replace(/^\/+|\/+$/g, '') || 'index').replace(/[^a-z0-9._/-]+/gi, '-');
  return path.join(outDir, `${name}.md`);
};

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!PLATFORMS.has(args.platform) || !args.url || !Number.isFinite(args.max) || !Number.isFinite(args.delay)) {
    console.error('Использование: node crawl-docs-browser.mjs <ozon|wb> <url> [--prefix путь] [--max N] [--delay мс] [--out dir] [--headed] [--dry-run]');
    process.exit(2);
  }
  const start = new URL(args.url);
  const prefix = args.prefix ?? start.pathname.replace(/[^/]*$/, '');
  const delay = Math.max(1000, args.delay);
  const outDir = path.resolve(args.out ?? path.join(root, 'docs', 'api-refs', '_docs', args.platform));
  const robots = await loadRobots(start.origin);

  const browser = await chromium.launch({ headless: !args.headed });
  const page = await (await browser.newContext({ locale: 'ru-RU' })).newPage();

  const queue = [start.href.split('#')[0]];
  const seen = new Set(queue);
  const index = [];
  let saved = 0;

  while (queue.length && index.length < args.max) {
    const url = queue.shift();
    const { pathname } = new URL(url);
    if (!allowedByRobots(robots, pathname)) { console.log(`robots.txt запрещает, пропуск: ${url}`); continue; }

    let status = null;
    try {
      const nav = await page.goto(url, { waitUntil: 'networkidle', timeout: 60_000 });
      status = nav ? nav.status() : null;
    } catch (e) {
      console.error(`не открылась: ${url} (${e.message})`);
      continue;
    }
    if (status && BLOCKED.has(status)) {
      console.error(`HTTP ${status} на ${url}. Скрипт не обходит блокировки: остановлено (сохранено страниц: ${saved}).`);
      console.error('Откройте страницу вручную в браузере и сохраните нужное, либо запустите с --headed.');
      await browser.close();
      await writeIndex(outDir, args, index);
      process.exit(3);
    }

    const { title, md, links } = await page.evaluate(extractMarkdown);
    for (const href of links) {
      let u; try { u = new URL(href); } catch { continue; }
      u.hash = '';
      if (u.origin !== start.origin || !u.pathname.startsWith(prefix)) continue;
      if (/\.(png|jpe?g|svg|gif|pdf|zip|css|js)$/i.test(u.pathname)) continue;
      if (!seen.has(u.href)) { seen.add(u.href); queue.push(u.href); }
    }

    const entry = { url, title, httpStatus: status, chars: md.length };
    if (!args.dryRun && md.length > 0) {
      const file = fileFor(outDir, url);
      const header = `<!-- источник: ${url}\n     получено: ${new Date().toISOString()}\n     sha256 текста: ${sha256(md)}\n     сырой материал для api-researcher, не выжимка -->\n\n`;
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, `${header}${md}\n`);
      entry.file = path.relative(outDir, file);
      entry.sha256 = sha256(md);
      saved++;
    }
    index.push(entry);
    console.log(`${args.dryRun ? 'найдена' : 'сохранена'} [${index.length}] ${title || '(без заголовка)'} ← ${url} (очередь: ${queue.length})`);
    await sleep(delay);
  }

  await browser.close();
  if (!args.dryRun) await writeIndex(outDir, args, index);
  if (queue.length) console.log(`Достигнут лимит --max ${args.max}; в очереди осталось ${queue.length} страниц.`);
  if (!saved && !args.dryRun) {
    console.error('Ничего не сохранено: страница пустая или ссылки вне --prefix. Попробуйте --headed и другой --prefix.');
    process.exit(1);
  }
}

async function writeIndex(outDir, args, index) {
  if (args.dryRun || !index.length) return;
  await mkdir(outDir, { recursive: true });
  await writeFile(path.join(outDir, 'INDEX.json'), JSON.stringify({
    platform: args.platform, startUrl: args.url, crawledAt: new Date().toISOString(), pages: index,
  }, null, 2) + '\n');
}

main().catch((e) => { console.error(e.message); process.exit(2); });
