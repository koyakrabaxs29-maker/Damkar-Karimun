// [Oultra29] Provisioning akun Anggota/Ketua Tim berbasis Nama Lengkap & NIP
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export type PeranPersonil = 'KETUA_TIM' | 'ANGGOTA';

export interface AkunPersonil {
  id: string;
  namaLengkap: string;
  nip: string;
  role: PeranPersonil;
  poskoAsal: string;
  aktif: boolean;
  dibuatPada: string;
}

const akunStore = new Map<string, AkunPersonil>();

function normalisasiNip(raw: unknown): string {
  return String(raw ?? '').replace(/\D+/g, '').trim();
}

function getRoleHeader(req: FastifyRequest): string {
  const hdr = req.headers['x-damkar-role'];
  return String(Array.isArray(hdr) ? hdr[0] : hdr ?? '').trim().toUpperCase();
}

function wajibAdminUtama(req: FastifyRequest, reply: FastifyReply): boolean {
  if (getRoleHeader(req) !== 'ADMIN_UTAMA') {
    reply.code(403).send({ ok: false, message: 'Akses ditolak: khusus ADMIN_UTAMA.' });
    return false;
  }
  return true;
}

export async function registerPersonilRoutes(app: FastifyInstance): Promise<void> {
  app.get('/api/v1/personil', async (req, reply) => {
    if (!wajibAdminUtama(req, reply)) return;
    return { ok: true, data: Array.from(akunStore.values()) };
  });

  app.post('/api/v1/personil', async (req, reply) => {
    if (!wajibAdminUtama(req, reply)) return;

    const body = (req.body ?? {}) as Record<string, unknown>;
    const namaLengkap = String(body.namaLengkap ?? '').trim();
    const nip = normalisasiNip(body.nip);
    const role: PeranPersonil = body.role === 'KETUA_TIM' ? 'KETUA_TIM' : 'ANGGOTA';
    const poskoAsal = String(body.poskoAsal ?? 'Posko Induk Balai Karimun').trim();

    if (namaLengkap.length < 3 || nip.length < 8) {
      return reply.code(400).send({
        ok: false,
        message: 'Nama Lengkap (min. 3 karakter) dan NIP (min. 8 digit) wajib diisi.',
      });
    }

    if (akunStore.has(nip)) {
      return reply.code(409).send({ ok: false, message: `NIP ${nip} sudah terdaftar.` });
    }

    const akun: AkunPersonil = {
      id: `pers-${nip}`,
      namaLengkap,
      nip,
      role,
      poskoAsal,
      aktif: true,
      dibuatPada: new Date().toISOString(),
    };
    akunStore.set(nip, akun);
    return reply.code(201).send({ ok: true, data: akun });
  });

  app.post('/api/v1/auth/anggota-login', async (req, reply) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const nip = normalisasiNip(body.nip);
    const namaInput = String(body.namaLengkap ?? '').trim().toLowerCase();

    const akun = akunStore.get(nip);
    if (!akun || !akun.aktif) {
      return reply.code(401).send({ ok: false, message: 'NIP tidak terdaftar atau nonaktif.' });
    }
    if (namaInput && akun.namaLengkap.toLowerCase() !== namaInput) {
      return reply.code(401).send({ ok: false, message: 'Nama Lengkap tidak cocok dengan NIP.' });
    }

    return {
      ok: true,
      data: {
        token: `damkar-nip-${Buffer.from(`${akun.nip}:${akun.role}`).toString('base64')}`,
        akun,
      },
    };
  });
}
