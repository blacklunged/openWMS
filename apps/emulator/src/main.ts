import { buildApp } from './app.ts';

const port = Number(process.env['EMULATOR_PORT'] ?? 8090);
const host = process.env['EMULATOR_HOST'] ?? '127.0.0.1';

const app = buildApp({ logger: true });
await app.listen({ port, host });
