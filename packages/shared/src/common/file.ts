import { z } from 'zod';

/**
 * Формат файла, который отдаёт площадка: этикетка грузоместа или документ отгрузки.
 * Перечень — `14-15-integrations.md §14.4`.
 */
export const FileFormat = {
  PDF: 'PDF',
  ZPL: 'ZPL',
  PNG: 'PNG',
} as const;
export type FileFormat = (typeof FileFormat)[keyof typeof FileFormat];
export const fileFormatSchema = z.enum(FileFormat);

/** Формат этикетки грузоместа — тот же перечень, что и у файлов площадки (`§14.4`). */
export type LabelFormat = FileFormat;
export const LabelFormat = FileFormat;
export const labelFormatSchema = fileFormatSchema;

/** Способ передачи содержимого файла: байтами или ссылкой на скачивание. */
export const FileContentKind = {
  BYTES: 'BYTES',
  URL: 'URL',
} as const;
export type FileContentKind = (typeof FileContentKind)[keyof typeof FileContentKind];

/**
 * Содержимое файла площадки. Площадки отдают и то и другое: готовые байты
 * или ссылку на скачивание — ядру достаточно различать эти два случая.
 */
export const fileContentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal(FileContentKind.BYTES), bytes: z.instanceof(Uint8Array) }),
  z.object({ kind: z.literal(FileContentKind.URL), url: z.url() }),
]);
export type FileContent = z.infer<typeof fileContentSchema>;
