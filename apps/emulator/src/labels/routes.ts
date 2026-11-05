import type { FastifyInstance } from 'fastify';
import type { Core } from '../core/core.ts';
import { CoreError } from '../core/errors.ts';
import { renderLabelPdf } from './pdf.ts';

/**
 * GET /files/labels/{taskId}.pdf — не метод Ozon, а цель `file_url` (допущение стенда 5: без авторизации).
 * PDF строится по запросу из ядра, на диск не пишется.
 */
export function labelFileRoutes(app: FastifyInstance, core: Core): void {
  app.get<{ Params: { file: string } }>('/files/labels/:file', async (req, reply) => {
    const match = /^(\d+)\.pdf$/.exec(req.params.file);
    if (!match) return reply.code(404).send({ message: 'not found' });
    try {
      const task = core.getLabelTask(Number(match[1]));
      const order = core.getOrder(task.postingNumber);
      const pdf = await renderLabelPdf({
        postingNumber: order.postingNumber,
        packageBarcode: order.packageBarcode,
        taskId: task.id,
        createdAt: task.createdAt,
      });
      return reply.type('application/pdf').send(Buffer.from(pdf));
    } catch (e) {
      if (e instanceof CoreError) return reply.code(404).send({ message: e.message });
      throw e;
    }
  });
}
