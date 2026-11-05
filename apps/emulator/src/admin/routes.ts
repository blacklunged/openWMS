import type { FastifyInstance } from 'fastify';
import type { Core } from '../core/core.ts';
import { CoreError } from '../core/errors.ts';

interface NewOrderBody {
  warehouse: { id: number; name: string };
  cutoff: string;
  lines: { offer_id: string; quantity: number; name?: string; price?: number }[];
}

const newOrderBody = {
  type: 'object',
  required: ['warehouse', 'cutoff', 'lines'],
  properties: {
    warehouse: {
      type: 'object',
      required: ['id', 'name'],
      properties: { id: { type: 'integer' }, name: { type: 'string', minLength: 1 } },
    },
    cutoff: { type: 'string' },
    lines: {
      type: 'array',
      minItems: 1,
      items: {
        type: 'object',
        required: ['offer_id', 'quantity'],
        properties: {
          offer_id: { type: 'string', minLength: 1 },
          quantity: { type: 'integer', minimum: 1 },
          name: { type: 'string' },
          price: { type: 'number', minimum: 0 },
        },
      },
    },
  },
} as const;

/** Управление стендом (16-emulator.md §16.2); не вызывается адаптером. Без авторизации. */
export function adminRoutes(app: FastifyInstance, core: Core): void {
  app.setErrorHandler((err: Error & { validation?: unknown }, _req, reply) => {
    const bad = err instanceof CoreError || err.validation !== undefined;
    return reply.code(bad ? 400 : 500).send({ message: err.message });
  });

  app.post('/admin/reset', async () => {
    core.reset();
    return { ok: true };
  });

  app.post<{ Body: NewOrderBody }>('/admin/orders', { schema: { body: newOrderBody } }, async (req, reply) => {
    const { warehouse, cutoff, lines } = req.body;
    const order = core.createOrder({
      warehouse,
      cutoff,
      lines: lines.map((l) => ({ offerId: l.offer_id, quantity: l.quantity, name: l.name, price: l.price })),
    });
    return reply.code(201).send(order);
  });

  app.get('/admin/state', async () => core.snapshot());
}
