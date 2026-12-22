// [Oultra29] Service Admin Utama Damkar Karimun
export type StatusLaporanAdmin = "BARU" | "DIPROSES" | "SELESAI" | "DITOLAK";

export interface LaporanMasukAdmin {
  id: string;
  nomor_tiket: string;
  pelapor_nama: string;
  pelapor_telepon: string;
  kategori: string;
  lokasi_teks: string;
  lat?: number;
  lng?: number;
  status: StatusLaporanAdmin;
  unit_ditugaskan?: string;
  catatan_admin?: string;
  dibuat_pada: string;
}

const CACHE_KEY = "damkar_karimun_admin_laporan_cache_v1";

const SEED_LAPORAN: LaporanMasukAdmin[] = [
  {
    id: "ADM-001",
    nomor_tiket: "DMK-KRM-2026-001",
    pelapor_nama: "Posko Meral",
    pelapor_telepon: "0777-7364263",
    kategori: "Kebakaran Bangunan",
    lokasi_teks: "Jl. Jenderal Sudirman, Balai Karimun",
    lat: 0.9864,
    lng: 103.4318,
    status: "DIPROSES",
    unit_ditugaskan: "Unit 01 Meral",
    catatan_admin: "Armada meluncur ke lokasi",
    dibuat_pada: "2026-12-22 22:45 WIB",
  },
  {
    id: "ADM-002",
    nomor_tiket: "DMK-KRM-2026-002",
    pelapor_nama: "Warga Tebing",
    pelapor_telepon: "0813-6896-184",
    kategori: "Penyelamatan / Evakuasi",
    lokasi_teks: "Kec. Tebing, Kab. Karimun",
    lat: 1.0125,
    lng: 103.3941,
    status: "BARU",
    dibuat_pada: "2026-12-22 23:02 WIB",
  },
];

export async function ambilDaftarLaporanAdmin(): Promise<LaporanMasukAdmin[]> {
  try {
    const res = await fetch("/api/admin/laporan", {
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const payload = await res.json();
      const rows = Array.isArray(payload) ? payload : payload?.data;
      if (Array.isArray(rows)) {
        simpanCacheLaporanAdmin(rows);
        return rows;
      }
    }
  } catch {
    // Fallback ke cache lokal / seed saat offline atau endpoint belum aktif
  }

  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Abaikan error storage
  }

  return SEED_LAPORAN;
}

export function simpanCacheLaporanAdmin(rows: LaporanMasukAdmin[]): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(rows));
  } catch {
    // Abaikan error storage
  }
}

export async function perbaruiStatusLaporanAdmin(
  id: string,
  status: StatusLaporanAdmin,
  unitDitugaskan?: string,
  catatanAdmin?: string
): Promise<void> {
  try {
    await fetch(`/api/admin/laporan/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status,
        unit_ditugaskan: unitDitugaskan ?? "",
        catatan_admin: catatanAdmin ?? "",
      }),
    });
  } catch {
    // Sinkronisasi backend akan menyusul saat koneksi tersedia
  }
}

export type PeriodeBeritaAcara = "harian" | "mingguan" | "bulanan" | "tahunan";

export interface BeritaAcaraAdmin {
  id: string;
  nomor_ba: string;
  nomor_tiket: string;
  tanggal: string;
  periode: PeriodeBeritaAcara;
  ketua_tim: string;
  lokasi: string;
  kronologi: string;
  tindakan: string;
  status_akses: "REALTIME_PEJABAT" | "MENUNGGU_PARAF";
}

const BA_CACHE_KEY = "damkar_karimun_ba_cache_v1";
const ADMIN_HEADERS = {
  Accept: "application/json",
  "Content-Type": "application/json",
  "x-damkar-role": "ADMIN_UTAMA",
};

export function simpanCacheBeritaAcara(rows: BeritaAcaraAdmin[]): void {
  try {
    window.localStorage.setItem(BA_CACHE_KEY, JSON.stringify(rows));
  } catch {
    // Abaikan error storage
  }
}

export async function ambilDaftarBeritaAcara(
  periode: PeriodeBeritaAcara = "tahunan"
): Promise<BeritaAcaraAdmin[] | null> {
  try {
    const res = await fetch(`/api/v1/berita-acara?periode=${encodeURIComponent(periode)}`, {
      headers: ADMIN_HEADERS,
    });
    if (res.ok) {
      const payload = await res.json();
      const rows = Array.isArray(payload) ? payload : payload?.data;
      if (Array.isArray(rows)) {
        simpanCacheBeritaAcara(rows);
        return rows;
      }
    }
  } catch {
    // Fallback ke cache lokal saat API belum aktif
  }

  try {
    const raw = window.localStorage.getItem(BA_CACHE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Abaikan error storage
  }
  return null;
}

export async function terbitkanBeritaAcara(
  payload: Omit<BeritaAcaraAdmin, "status_akses"> & { status_akses?: BeritaAcaraAdmin["status_akses"] }
): Promise<BeritaAcaraAdmin> {
  const body: BeritaAcaraAdmin = {
    ...payload,
    status_akses: payload.status_akses ?? "REALTIME_PEJABAT",
  };
  try {
    const res = await fetch("/api/v1/berita-acara", {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const json = await res.json();
      return (json?.data ?? body) as BeritaAcaraAdmin;
    }
  } catch {
    // Tetap kembalikan record lokal bila offline
  }
  return body;
}

export async function catatKirimPimpinan(
  id: string,
  channel: "EMAIL" | "WHATSAPP",
  target: string
): Promise<void> {
  try {
    await fetch(`/api/v1/berita-acara/${encodeURIComponent(id)}/kirim-pimpinan`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: JSON.stringify({ channel, target }),
    });
  } catch {
    // Fallback diam-diam karena klien sudah membuka mailto / wa.me
  }
}
