import Fastify from 'fastify';
import type { FastifyInstance } from 'fastify';
import { adminRoutes } from './admin/routes.ts';
import { createCore } from './core/core.ts';
import type { Core } from './core/core.ts';
import { ozonFacade } from './facades/ozon/routes.ts';
import { labelFileRoutes } from './labels/routes.ts';

/** Сборка приложения без listen — для тестов через `app.inject`. */
export function buildApp(opts: { logger?: boolean; core?: Core } = {}): FastifyInstance {
  const core = opts.core ?? createCore();
  const app = Fastify({
    logger: opts.logger === true ? { redact: ['req.headers["api-key"]', 'req.headers["client-id"]'] } : false,
    // Без приведения типов: "5" вместо 5 — ошибка запроса, как у строгого API.
    ajv: { customOptions: { coerceTypes: false, removeAdditional: false } },
  });

  // Каждый плагин инкапсулирован: свои hook'и авторизации и обработчик ошибок.
  void app.register(async (scope) => ozonFacade(scope, core));
  void app.register(async (scope) => adminRoutes(scope, core));
  void app.register(async (scope) => labelFileRoutes(scope, core));
  return app;
}
