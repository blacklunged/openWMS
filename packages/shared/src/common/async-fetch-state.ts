import { z } from 'zod';

/**
 * Состояние асинхронной выдачи файла площадкой: этикетки и документы отгрузки
 * формируются не мгновенно, поэтому `NOT_READY` означает «повторить позже»
 * (`14-15-integrations.md §14.4`, `§15.4`).
 */
export const AsyncFetchState = {
  READY: 'READY',
  NOT_READY: 'NOT_READY',
  FAILED: 'FAILED',
} as const;
export type AsyncFetchState = (typeof AsyncFetchState)[keyof typeof AsyncFetchState];
export const asyncFetchStateSchema = z.enum(AsyncFetchState);
