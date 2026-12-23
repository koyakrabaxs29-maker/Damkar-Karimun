// [Oultra29] Entry point Fastify Damkar Kabupaten Karimun
import Fastify from 'fastify';
import { registerReportRoutes } from './modules/reports/reports.routes.js';
import { registerBeritaAcaraRoutes } from './modules/reports/berita-acara.routes.js';
import { registerPersonilRoutes } from './modules/personil/personil.routes.js';

const app = Fastify({ logger: true });

app.get('/health', async () => ({ ok: true, service: 'damkar-karimun-api' }));

await app.register(registerReportRoutes);
await app.register(registerBeritaAcaraRoutes);
await app.register(registerPersonilRoutes);

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';

await app.listen({ port, host });