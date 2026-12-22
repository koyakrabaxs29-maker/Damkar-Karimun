// [Oultra29] Endpoint Berita Acara Kejadian Lapangan (Fastify)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export type PeriodeBA = 'harian' | 'mingguan' | 'bulanan' | 'tahunan';
export type PeranSistem = 'ADMIN_UTAMA' | 'KETUA_TIM' | 'ANGGOTA' | 'PELAPOR';

export interface BeritaAcaraRecord {
  id: string;
  nomor_ba: string;
  nomor_tiket: string;
  tanggal: string;
  periode: PeriodeBA;
  ketua_tim: string;
  lokasi: string;
  kronologi: string;
  tindakan: string;
  status_akses: 'REALTIME_PEJABAT' | 'MENUNGGU_PARAF';
}

const PERIOD_WEIGHT: Record<PeriodeBA, number> = {
  harian: 1,
  mingguan: 2,
  bulanan: 3,
  tahunan: 4,
};

const baStore: BeritaAcaraRecord[] = [
  {
    id: 'BA-001',
    nomor_ba: 'BA/DMK-KRM/XII/2026/01',
    nomor_tiket: 'DMK-KRM-2026-001',
    tanggal: '2026-12-22 22:55 WIB',
    periode: 'harian',
    ketua_tim: 'Bripka Hendra (Ketua Tim A)',
    lokasi: 'Jl. Jenderal Sudirman, Balai Karimun',
    kronologi: 'Terdeteksi asap tebal pada bagian atap ruko; api berhasil dilokalisir.',
    tindakan: 'Pengerahan Unit 01 Meral, pendinginan menyeluruh, pendataan pemilik.',
    status_akses: 'REALTIME_PEJABAT',
  },
];

function bacaPeran(request: FastifyRequest): PeranSistem {
  const raw = String(request.headers['x-damkar-role'] ?? 'ADMIN_UTAMA').toUpperCase();
  if (raw === 'KETUA_TIM' || raw === 'ANGGOTA' || raw === 'PELAPOR') return raw;
  return 'ADMIN_UTAMA';
}

export async function registerBeritaAcaraRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.get(
    '/api/v1/berita-acara',
    async (request: FastifyRequest<{ Querystring: { periode?: PeriodeBA } }>, reply: FastifyReply) => {
      const role = bacaPeran(request);
      if (role === 'PELAPOR') {
        return reply.code(403).send({ ok: false, code: 'FORBIDDEN_ROLE', message: 'Pelapor tidak memiliki akses ke Berita Acara.' });
      }
      const periode = request.query?.periode ?? 'tahunan';
      const maxWeight = PERIOD_WEIGHT[periode] ?? 4;
      const data = baStore.filter((item) => PERIOD_WEIGHT[item.periode] <= maxWeight);
      return reply.send({ ok: true, realtime_access: true, data });
    }
  );

  fastify.post(
    '/api/v1/berita-acara',
    async (request: FastifyRequest<{ Body: Partial<BeritaAcaraRecord> }>, reply: FastifyReply) => {
      const role = bacaPeran(request);
      if (role !== 'KETUA_TIM' && role !== 'ADMIN_UTAMA') {
        return reply.code(403).send({ ok: false, code: 'FORBIDDEN_ROLE', message: 'Hanya Ketua Tim atau Admin Utama yang dapat menerbitkan BA.' });
      }
      const body = request.body ?? {};
      if (!body.kronologi?.trim() || !body.tindakan?.trim()) {
        return reply.code(400).send({ ok: false, code: 'INVALID_BA', message: 'Kronologi dan tindakan wajib diisi.' });
      }
      const record: BeritaAcaraRecord = {
        id: body.id || `BA-${Date.now()}`,
        nomor_ba: body.nomor_ba || `BA/DMK-KRM/XII/2026/${String(baStore.length + 1).padStart(2, '0')}`,
        nomor_tiket: body.nomor_tiket || 'DMK-KRM-2026-NEW',
        tanggal: body.tanggal || new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB',
        periode: body.periode || 'harian',
        ketua_tim: body.ketua_tim || 'Ketua Tim',
        lokasi: body.lokasi || 'Kab. Karimun',
        kronologi: body.kronologi.trim(),
        tindakan: body.tindakan.trim(),
        status_akses: 'REALTIME_PEJABAT',
      };
      baStore.unshift(record);
      return reply.code(201).send({ ok: true, data: record });
    }
  );

  fastify.post(
    '/api/v1/berita-acara/:id/kirim-pimpinan',
    async (
      request: FastifyRequest<{ Params: { id: string }; Body: { channel?: 'EMAIL' | 'WHATSAPP'; target?: string } }>,
      reply: FastifyReply
    ) => {
      const role = bacaPeran(request);
      if (role !== 'ADMIN_UTAMA') {
        return reply.code(403).send({ ok: false, code: 'FORBIDDEN_ROLE', message: 'Distribusi pimpinan hanya diizinkan untuk Admin Utama.' });
      }
      const item = baStore.find((ba) => ba.id === request.params.id);
      if (!item) {
        return reply.code(404).send({ ok: false, code: 'NOT_FOUND', message: 'Berita Acara tidak ditemukan.' });
      }
      return reply.send({
        ok: true,
        ba_id: item.id,
        channel: request.body?.channel ?? 'WHATSAPP',
        target: request.body?.target ?? '',
        logged_at: new Date().toISOString(),
      });
    }
  );
}