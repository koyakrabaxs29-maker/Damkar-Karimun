// [Oultra29] Endpoint Pengaduan Damkar Kabupaten Karimun (Fastify)
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export interface IncomingReportBody {
  client_report_id: string;
  nomor_whatsapp: string;
  kategori_kejadian: string;
  deskripsi: string;
  lokasi_gps: {
    latitude: number;
    longitude: number;
    accuracy_meters: number;
    is_mock_location: boolean;
    captured_at: string;
  };
  media_urls?: string[];
  persetujuan_uu_ite: {
    disetujui: boolean;
    versi_teks: string;
    waktu_persetujuan: string;
  };
  timestamp_klien: string;
}

interface RateEntry {
  count: number;
  resetAt: number;
}

const waRateStore = new Map<string, RateEntry>();
const seenIdempotencyKeys = new Set<string>();
const WA_REGEX = /^628[0-9]{8,12}$/;
const WINDOW_MS = 5 * 60 * 1000;
const MAX_REPORTS_PER_WINDOW = 3;

function checkWaRateLimit(wa: string, now: number): boolean {
  const current = waRateStore.get(wa);
  if (!current || now > current.resetAt) {
    waRateStore.set(wa, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (current.count >= MAX_REPORTS_PER_WINDOW) return false;
  current.count += 1;
  return true;
}

export async function registerReportRoutes(fastify: FastifyInstance): Promise<void> {
  fastify.post('/api/v1/reports', async (request: FastifyRequest<{ Body: IncomingReportBody }>, reply: FastifyReply) => {
    const body = request.body;
    const now = Date.now();

    if (!body || !body.client_report_id || !body.nomor_whatsapp || !body.lokasi_gps) {
      return reply.code(400).send({ ok: false, code: "INVALID_PAYLOAD", message: "Payload laporan tidak lengkap." });
    }

    if (seenIdempotencyKeys.has(body.client_report_id)) {
      return reply.code(200).send({ ok: true, deduplicated: true, client_report_id: body.client_report_id });
    }

    const cleanWa = body.nomor_whatsapp.replace(/\D/g, "");
    const normalizedWa = cleanWa.startsWith("0") ? `62${cleanWa.slice(1)}` : cleanWa;
    if (!WA_REGEX.test(normalizedWa)) {
      return reply.code(422).send({ ok: false, code: "INVALID_WA", message: "Nomor WhatsApp wajib format 628xxx aktif." });
    }

    if (!checkWaRateLimit(normalizedWa, now)) {
      return reply.code(429).send({ ok: false, code: "RATE_LIMITED", message: "Terlalu banyak laporan dari nomor WhatsApp ini." });
    }

    const { latitude, longitude, accuracy_meters, is_mock_location } = body.lokasi_gps;
    const validCoords = latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
    if (!validCoords || accuracy_meters < 0 || accuracy_meters > 100) {
      return reply.code(422).send({ ok: false, code: "INVALID_GPS", message: "Koordinat GPS wajib aktif dengan akurasi maksimal 100m." });
    }

    if (!body.persetujuan_uu_ite?.disetujui) {
      return reply.code(422).send({ ok: false, code: "UU_ITE_REQUIRED", message: "Persetujuan peringatan UU ITE wajib dicentang." });
    }

    seenIdempotencyKeys.add(body.client_report_id);
    const flaggedMock = Boolean(is_mock_location);

    // TODO [Oultra29]: Simpan ke PostgreSQL PostGIS + insert log_gps_pelapor + enqueue broadcast FCM seluruh personil
    return reply.code(201).send({
      ok: true,
      client_report_id: body.client_report_id,
      nomor_whatsapp: normalizedWa,
      status_awal: flaggedMock ? "MENUNGGU_VERIFIKASI" : "BROADCAST_PERSONIL",
      indikasi_mock_gps: flaggedMock,
      ip_pelapor: request.ip,
      diterima_pada: new Date(now).toISOString(),
    });
  });
}
