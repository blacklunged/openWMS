import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import fontkit from '@pdf-lib/fontkit';
import bwipjs from 'bwip-js';
import { PDFDocument, rgb } from 'pdf-lib';
import { toDate } from '../core/clock.ts';

// INV-13: структура этикетки как у площадки (ШК + номер отправления), но без логотипов
// и фирменного стиля; крупная пометка и название «Ozon-like» обязательны.
export const LABEL_WARNING = 'ЭМУЛЯТОР — НЕ ДЛЯ ОТПРАВКИ';
export const LABEL_TITLE = 'Ozon-like';

const MM = 72 / 25.4;
const WIDTH = 120 * MM;
const HEIGHT = 75 * MM;

const require = createRequire(import.meta.url);
const fontPath = require.resolve('dejavu-fonts-ttf/ttf/DejaVuSans-Bold.ttf');

export interface LabelData {
  postingNumber: string;
  /** Уникальный ШК грузоместа, кодируется Code128. */
  packageBarcode: string;
  taskId: number;
  createdAt: string;
}

export async function renderLabelPdf(data: LabelData): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const font = await doc.embedFont(await readFile(fontPath), { subset: true });
  // Пометка дублируется в метаданных: текст в потоке PDF закодирован глифами и в сыром виде не ищется.
  doc.setTitle(`${LABEL_TITLE} — ${LABEL_WARNING}`);
  doc.setSubject(LABEL_WARNING);
  doc.setCreationDate(toDate(data.createdAt));
  doc.setModificationDate(toDate(data.createdAt));

  const page = doc.addPage([WIDTH, HEIGHT]);
  const black = rgb(0, 0, 0);
  const margin = 8;

  // Рамка вокруг пометки.
  page.drawRectangle({ x: margin, y: HEIGHT - 40, width: WIDTH - 2 * margin, height: 30, borderColor: black, borderWidth: 2 });
  const warnSize = 15;
  page.drawText(LABEL_WARNING, {
    x: (WIDTH - font.widthOfTextAtSize(LABEL_WARNING, warnSize)) / 2,
    y: HEIGHT - 31,
    size: warnSize,
    font,
    color: black,
  });

  page.drawText(LABEL_TITLE, { x: margin, y: HEIGHT - 56, size: 11, font, color: black });
  page.drawText(`Отправление ${data.postingNumber}`, { x: margin, y: HEIGHT - 72, size: 12, font, color: black });
  page.drawText(`Грузоместо 1 из 1 · задание ${data.taskId}`, { x: margin, y: HEIGHT - 86, size: 8, font, color: black });

  const png = await bwipjs.toBuffer({ bcid: 'code128', text: data.packageBarcode, scale: 3, height: 12, includetext: false });
  const image = await doc.embedPng(png);
  const barcodeWidth = Math.min(image.width * 0.6, WIDTH - 2 * margin);
  const barcodeHeight = (image.height / image.width) * barcodeWidth;
  page.drawImage(image, { x: (WIDTH - barcodeWidth) / 2, y: 28, width: barcodeWidth, height: barcodeHeight });
  const textSize = 10;
  page.drawText(data.packageBarcode, {
    x: (WIDTH - font.widthOfTextAtSize(data.packageBarcode, textSize)) / 2,
    y: 14,
    size: textSize,
    font,
    color: black,
  });

  return doc.save();
}
