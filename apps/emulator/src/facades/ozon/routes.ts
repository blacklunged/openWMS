import type { FastifyInstance, FastifyReply } from 'fastify';
import type { Core } from '../../core/core.ts';
import { CoreError } from '../../core/errors.ts';
import { rpcStatus, toCoreStatuses, toCreatedTask, toDetailPosting, toHttpError, toLabelStatus, toListPosting, toShipAdditionalData } from './mapping.ts';
import { labelCreateBody, labelGetBody, postingGetBody, shipBody, unfulfilledListBody } from './schemas.ts';

interface UnfulfilledListBody {
  cursor?: string;
  filter?: {
    cutoff_from?: string;
    cutoff_to?: string;
    delivering_date_from?: string;
    delivering_date_to?: string;
    statuses?: string[];
    warehouse_ids?: string[];
  };
  limit?: number;
  sort_dir?: string;
}

/**
 * Фасад Ozon: валидация, маппинг и вызовы ядра. Логики домена здесь нет.
 * Пути и поля — docs/api-refs/ozon/posting-fbs-*.md.
 */
export function ozonFacade(app: FastifyInstance, core: Core): void {
  // Авторизация: Client-Id и Api-Key — непустые (16-emulator.md §16.1). Значения не логируются.
  // В источнике для методов нет 401; отказ — 403 «Доступ запрещён».
  app.addHook('preHandler', async (req, reply) => {
    const ok = (h: unknown) => typeof h === 'string' && h.trim() !== '';
    if (!ok(req.headers['client-id']) || !ok(req.headers['api-key'])) {
      return reply.code(403).send(rpcStatus(7, 'Доступ запрещён: нужны заголовки Client-Id и Api-Key'));
    }
    return undefined;
  });

  // Ошибки валидации схем и ядра — в формате rpcStatus.
  app.setErrorHandler((err: Error & { validation?: unknown; statusCode?: number }, _req, reply: FastifyReply) => {
    if (err instanceof CoreError) {
      const { http, body } = toHttpError(err);
      return reply.code(http).send(body);
    }
    if (err.validation !== undefined || (err.statusCode !== undefined && err.statusCode < 500)) {
      return reply.code(400).send(rpcStatus(3, err.message));
    }
    return reply.code(500).send(rpcStatus(13, 'Внутренняя ошибка сервера'));
  });

  app.post<{ Body: UnfulfilledListBody }>('/v4/posting/fbs/unfulfilled/list', { schema: { body: unfulfilledListBody } }, async (req) => {
    const { filter, sort_dir: sortDir, limit, cursor } = req.body;
    const usesCutoff = filter?.cutoff_from !== undefined || filter?.cutoff_to !== undefined;
    const usesDelivering = filter?.delivering_date_from !== undefined || filter?.delivering_date_to !== undefined;
    if (usesCutoff && usesDelivering) {
      throw new CoreError('INVALID_INPUT', 'Фильтры cutoff и delivering_date нельзя использовать вместе');
    }
    const result = core.listOrders({
      statuses: filter?.statuses ? toCoreStatuses(filter.statuses) : undefined,
      cutoffFrom: filter?.cutoff_from,
      cutoffTo: filter?.cutoff_to,
      warehouseIds: filter?.warehouse_ids?.map(Number),
      sortDir: sortDir?.toLowerCase() === 'desc' ? 'desc' : 'asc',
      limit: limit ?? 100,
      cursor: cursor ?? '',
    });
    return { count: result.orders.length, cursor: result.cursor, has_next: result.hasNext, postings: result.orders.map(toListPosting) };
  });

  app.post<{ Body: { posting_number: string } }>('/v3/posting/fbs/get', { schema: { body: postingGetBody } }, async (req) => ({
    result: toDetailPosting(core.getOrder(req.body.posting_number)),
  }));

  app.post<{ Body: { posting_number: string; with?: { additional_data?: boolean } } }>(
    '/v4/posting/fbs/ship',
    { schema: { body: shipBody } },
    async (req) => {
      const order = core.packOrder(req.body.posting_number);
      return {
        result: [order.postingNumber],
        ...(req.body.with?.additional_data === true ? { additional_data: [toShipAdditionalData(order)] } : {}),
      };
    },
  );

  app.post<{ Body: { posting_numbers: string[] } }>('/v3/posting/fbs/package-label/create', { schema: { body: labelCreateBody } }, async (req) => ({
    tasks: core.requestLabels(req.body.posting_numbers).map(toCreatedTask),
  }));

  app.post<{ Body: { task_id: number } }>('/v2/posting/fbs/package-label/get', { schema: { body: labelGetBody } }, async (req) => {
    const task = core.getLabelTask(req.body.task_id);
    return toLabelStatus(`${req.protocol}://${req.headers.host ?? 'localhost'}/files/labels/${task.id}.pdf`);
  });
}
