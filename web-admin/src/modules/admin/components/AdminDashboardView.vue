<!-- [Oultra29] Workspace Admin Utama: Beranda, Laporan (BA), Personil -->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  ambilDaftarLaporanAdmin,
  perbaruiStatusLaporanAdmin,
  ambilDaftarBeritaAcara,
  catatKirimPimpinan,
  simpanCacheBeritaAcara,
  simpanCacheLaporanAdmin,
  terbitkanBeritaAcara,
  type LaporanMasukAdmin,
  type StatusLaporanAdmin,
} from "../services/adminLaporanService";

export type MenuAdminUtama = "beranda" | "laporan" | "personil";
export type PeriodeLaporan = "harian" | "mingguan" | "bulanan" | "tahunan";

export interface BeritaAcaraKejadian {
  id: string;
  nomor_ba: string;
  nomor_tiket: string;
  tanggal: string;
  periode: PeriodeLaporan;
  ketua_tim: string;
  lokasi: string;
  kronologi: string;
  tindakan: string;
  status_akses: "REALTIME_PEJABAT" | "MENUNGGU_PARAF";
}

const props = withDefaults(
  defineProps<{
    activeMenu?: MenuAdminUtama;
  }>(),
  {
    activeMenu: "beranda",
  }
);

const emit = defineEmits<{
  (e: "update:activeMenu", menu: MenuAdminUtama): void;
  (e: "notify", pesan: string): void;
}>();

const daftarLaporan = ref<LaporanMasukAdmin[]>([]);
const sedangMemuat = ref(false);
const filterStatus = ref<"SEMUA" | StatusLaporanAdmin>("SEMUA");
const kataKunci = ref("");
const laporanTerpilihId = ref<string | null>(null);
const unitInput = ref("");
const catatanInput = ref("");
const pesanStatus = ref("");

// State Berita Acara Kejadian Lapangan (Ketua Tim -> Pejabat Berwenang)
const periodeBA = ref<PeriodeLaporan>("harian");
const baTerpilihId = ref<string>("BA-001");
const ketuaTimBaru = ref("Ipda / Katim Regu A");
const nomorTiketBaru = ref("DMK-KRM-2026-001");
const lokasiBaBaru = ref("Jl. Jenderal Sudirman, Balai Karimun");
const kronologiBaBaru = ref("");
const tindakanBaBaru = ref("");
const emailPimpinan = ref("pimpinan.damkar@karimunkab.go.id");
const waPimpinan = ref("628136896184");

const daftarBeritaAcara = ref<BeritaAcaraKejadian[]>([
  {
    id: "BA-001",
    nomor_ba: "BA/DMK-KRM/XII/2026/01",
    nomor_tiket: "DMK-KRM-2026-001",
    tanggal: "2026-12-22 22:55 WIB",
    periode: "harian",
    ketua_tim: "Bripka Hendra (Ketua Tim A)",
    lokasi: "Jl. Jenderal Sudirman, Balai Karimun",
    kronologi: "Terdeteksi asap tebal pada bagian atap ruko; api berhasil dilokalisir.",
    tindakan: "Pengerahan Unit 01 Meral, pendinginan menyeluruh, pendataan pemilik.",
    status_akses: "REALTIME_PEJABAT",
  },
  {
    id: "BA-002",
    nomor_ba: "BA/DMK-KRM/XII/2026/02",
    nomor_tiket: "DMK-KRM-2026-002",
    tanggal: "2026-12-19 14:20 WIB",
    periode: "mingguan",
    ketua_tim: "Aipda Rahman (Ketua Tim B)",
    lokasi: "Kec. Tebing, Kab. Karimun",
    kronologi: "Evakuasi sarang tawon berbahaya dekat fasilitas umum.",
    tindakan: "Pengamanan area dan evakuasi aman tanpa korban jiwa.",
    status_akses: "REALTIME_PEJABAT",
  },
  {
    id: "BA-003",
    nomor_ba: "BA/DMK-KRM/XI/2026/09",
    nomor_tiket: "DMK-KRM-2026-089",
    tanggal: "2026-11-28 09:10 WIB",
    periode: "bulanan",
    ketua_tim: "Bripka Hendra (Ketua Tim A)",
    lokasi: "Meral Barat, Kab. Karimun",
    kronologi: "Kebakaran lahan semak seluas ±0,5 ha akibat pembukaan lahan.",
    tindakan: "Penyekatan jalur api dan pembasahan perimeter.",
    status_akses: "REALTIME_PEJABAT",
  },
  {
    id: "BA-004",
    nomor_ba: "BA/DMK-KRM/2026/REKAP",
    nomor_tiket: "REKAP-TAHUN-2026",
    tanggal: "2026-12-01 08:00 WIB",
    periode: "tahunan",
    ketua_tim: "Komandan Regu Posko Induk",
    lokasi: "Seluruh Wilayah Kab. Karimun",
    kronologi: "Rekapitulasi kejadian kebakaran dan penyelamatan tahun berjalan.",
    tindakan: "Audit kesiapan armada, waktu tanggap, dan arsip BA.",
    status_akses: "REALTIME_PEJABAT",
  },
]);

// Data Personil & Jadwal Piket
const filterPeranPiket = ref<"SEMUA" | "Admin Aplikasi" | "Ketua Tim" | "Anggota">("SEMUA");
const daftarPersonil = ref([
  { nama: "Muhammad Harith", peran: "Admin Aplikasi" as const, regu: "Shift Pagi / Sistem", posko: "Posko Induk Meral", status: "Bertugas" },
  { nama: "Nadia Putri", peran: "Admin Aplikasi" as const, regu: "Shift Malam / Sistem", posko: "Posko Induk Meral", status: "Siaga" },
  { nama: "Bripka Hendra", peran: "Ketua Tim" as const, regu: "Regu A", posko: "Posko Induk Meral", status: "Piket Aktif" },
  { nama: "Aipda Rahman", peran: "Ketua Tim" as const, regu: "Regu B", posko: "Posko Tebing", status: "Piket Aktif" },
  { nama: "Brigadir Fauzi", peran: "Anggota" as const, regu: "Regu A", posko: "Posko Induk Meral", status: "Piket Aktif" },
  { nama: "Briptu Dwi", peran: "Anggota" as const, regu: "Regu B", posko: "Posko Tanjung Batu", status: "Lepas Piket" },
]);

const ringkasan = computed(() => {
  const rows = daftarLaporan.value;
  return {
    total: rows.length,
    baru: rows.filter((r) => r.status === "BARU").length,
    diproses: rows.filter((r) => r.status === "DIPROSES").length,
    selesai: rows.filter((r) => r.status === "SELESAI").length,
  };
});

const daftarTersaring = computed(() => {
  const q = kataKunci.value.trim().toLowerCase();
  return daftarLaporan.value.filter((item) => {
    const cocokStatus = filterStatus.value === "SEMUA" || item.status === filterStatus.value;
    const cocokTeks =
      !q ||
      item.nomor_tiket.toLowerCase().includes(q) ||
      item.pelapor_nama.toLowerCase().includes(q) ||
      item.kategori.toLowerCase().includes(q) ||
      item.lokasi_teks.toLowerCase().includes(q);
    return cocokStatus && cocokTeks;
  });
});

const laporanTerpilih = computed(
  () => daftarLaporan.value.find((r) => r.id === laporanTerpilihId.value) ?? null
);

const bobotPeriode: Record<PeriodeLaporan, number> = {
  harian: 1,
  mingguan: 2,
  bulanan: 3,
  tahunan: 4,
};

const baTersaring = computed(() => {
  const batas = bobotPeriode[periodeBA.value];
  return daftarBeritaAcara.value.filter((ba) => bobotPeriode[ba.periode] <= batas);
});

const baAktif = computed(
  () =>
    daftarBeritaAcara.value.find((ba) => ba.id === baTerpilihId.value) ??
    baTersaring.value[0] ??
    null
);

const personilTersaring = computed(() => {
  if (filterPeranPiket.value === "SEMUA") return daftarPersonil.value;
  return daftarPersonil.value.filter((p) => p.peran === filterPeranPiket.value);
});

async function muatUlang(): Promise<void> {
  sedangMemuat.value = true;
  pesanStatus.value = "";
  try {
    const rows = await ambilDaftarLaporanAdmin();
    daftarLaporan.value = rows;
    const remoteBa = await ambilDaftarBeritaAcara(periodeBA.value);
    if (remoteBa && remoteBa.length > 0) {
      daftarBeritaAcara.value = remoteBa;
    }
    if (!laporanTerpilihId.value && rows.length > 0) {
      pilihLaporan(rows[0]);
    }
  } finally {
    sedangMemuat.value = false;
  }
}

function pilihLaporan(item: LaporanMasukAdmin): void {
  laporanTerpilihId.value = item.id;
  unitInput.value = item.unit_ditugaskan ?? "";
  catatanInput.value = item.catatan_admin ?? "";
}

async function ubahStatus(statusBaru: StatusLaporanAdmin): Promise<void> {
  const target = laporanTerpilih.value;
  if (!target) return;
  target.status = statusBaru;
  target.unit_ditugaskan = unitInput.value.trim() || undefined;
  target.catatan_admin = catatanInput.value.trim() || undefined;
  simpanCacheLaporanAdmin(daftarLaporan.value);
  await perbaruiStatusLaporanAdmin(target.id, statusBaru, target.unit_ditugaskan, target.catatan_admin);
  const msg = `Tiket ${target.nomor_tiket} diperbarui ke ${statusBaru}.`;
  pesanStatus.value = msg;
  emit("notify", msg);
}

async function salinKoordinat(item: LaporanMasukAdmin): Promise<void> {
  if (item.lat === undefined || item.lng === undefined) return;
  const teks = `${item.lat.toFixed(6)}, ${item.lng.toFixed(6)}`;
  try {
    await navigator.clipboard?.writeText(teks);
  } catch {}
  const msg = `Koordinat ${teks} disalin.`;
  pesanStatus.value = msg;
  emit("notify", msg);
}

async function simpanBeritaAcara(): Promise<void> {
  if (!kronologiBaBaru.value.trim() || !tindakanBaBaru.value.trim()) {
    emit("notify", "Lengkapi kronologi dan tindakan lapangan sebelum menyimpan Berita Acara.");
    return;
  }
  const baru: BeritaAcaraKejadian = {
    id: `BA-${Date.now()}`,
    nomor_ba: `BA/DMK-KRM/XII/2026/${String(daftarBeritaAcara.value.length + 1).padStart(2, "0")}`,
    nomor_tiket: nomorTiketBaru.value.trim() || "DMK-KRM-2026-NEW",
    tanggal: new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) + " WIB",
    periode: periodeBA.value,
    ketua_tim: ketuaTimBaru.value.trim() || "Ketua Tim",
    lokasi: lokasiBaBaru.value.trim() || "Kab. Karimun",
    kronologi: kronologiBaBaru.value.trim(),
    tindakan: tindakanBaBaru.value.trim(),
    status_akses: "REALTIME_PEJABAT",
  };
  const tersimpan = await terbitkanBeritaAcara(baru);
  daftarBeritaAcara.value.unshift(tersimpan);
  simpanCacheBeritaAcara(daftarBeritaAcara.value);
  baTerpilihId.value = tersimpan.id;
  kronologiBaBaru.value = "";
  tindakanBaBaru.value = "";
  emit("notify", `Berita Acara ${baru.nomor_ba} diterbitkan & sinkron real-time ke Pejabat Berwenang.`);
}

function formatRingkasanPimpinan(ba: BeritaAcaraKejadian): string {
  return [
    "LAPORAN PIMPINAN — BERITA ACARA KEJADIAN LAPANGAN",
    `No. BA: ${ba.nomor_ba} (Tiket: ${ba.nomor_tiket})`,
    `Periode: ${ba.periode.toUpperCase()} | Waktu: ${ba.tanggal}`,
    `Ketua Tim: ${ba.ketua_tim}`,
    `Lokasi: ${ba.lokasi}`,
    `Kronologi: ${ba.kronologi}`,
    `Tindakan: ${ba.tindakan}`,
  ].join("\n");
}

function kirimViaWhatsApp(ba: BeritaAcaraKejadian): void {
  const nomor = waPimpinan.value.replace(/D/g, "") || "628136896184";
  const teks = encodeURIComponent(formatRingkasanPimpinan(ba));
  void catatKirimPimpinan(ba.id, "WHATSAPP", nomor);
  window.open(`https://wa.me/${nomor}?text=${teks}`, "_blank", "noopener,noreferrer");
  emit("notify", `Draft WhatsApp Berita Acara ${ba.nomor_ba} dibuka untuk Pimpinan.`);
}

function kirimViaEmail(ba: BeritaAcaraKejadian): void {
  const subject = encodeURIComponent(`[Laporan Pimpinan] ${ba.nomor_ba} - ${ba.lokasi}`);
  const body = encodeURIComponent(formatRingkasanPimpinan(ba));
  void catatKirimPimpinan(ba.id, "EMAIL", emailPimpinan.value);
  window.location.href = `mailto:${encodeURIComponent(emailPimpinan.value)}?subject=${subject}&body=${body}`;
  emit("notify", `Draft Email Berita Acara ${ba.nomor_ba} disiapkan ke ${emailPimpinan.value}.`);
}

function badgeClass(status: StatusLaporanAdmin): string {
  if (status === "BARU") return "bg-amber-500/15 text-amber-200 border-amber-400/40";
  if (status === "DIPROSES") return "bg-sky-500/15 text-sky-200 border-sky-400/40";
  if (status === "SELESAI") return "bg-emerald-500/15 text-emerald-200 border-emerald-400/40";
  return "bg-rose-500/15 text-rose-200 border-rose-400/40";
}

onMounted(() => {
  void muatUlang();
});
</script>

<template>
  <div class="space-y-6">
    <!-- BERANDA: Ringkasan Laporan Masyarakat & Penanganannya -->
    <section v-if="activeMenu === 'beranda'" class="space-y-5">
      <div class="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <div class="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Laporan</p>
          <p class="mt-1.5 text-3xl font-extrabold text-white">{{ ringkasan.total }}</p>
          <p class="mt-1 text-xs text-slate-400">Laporan masyarakat masuk</p>
        </div>
        <div class="rounded-2xl border border-amber-500/30 bg-amber-950/30 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Menunggu Verifikasi</p>
          <p class="mt-1.5 text-3xl font-extrabold text-amber-200">{{ ringkasan.baru }}</p>
          <p class="mt-1 text-xs text-amber-200/70">Perlu disposisi segera</p>
        </div>
        <div class="rounded-2xl border border-sky-500/30 bg-sky-950/30 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-sky-300">Sedang Ditangani</p>
          <p class="mt-1.5 text-3xl font-extrabold text-sky-200">{{ ringkasan.diproses }}</p>
          <p class="mt-1 text-xs text-sky-200/70">Armada aktif di lapangan</p>
        </div>
        <div class="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-4">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Selesai Ditangani</p>
          <p class="mt-1.5 text-3xl font-extrabold text-emerald-200">{{ ringkasan.selesai }}</p>
          <p class="mt-1 text-xs text-emerald-200/70">Tercatat di rekap posko</p>
        </div>
      </div>

      <div class="grid gap-5 xl:grid-cols-12">
        <div class="space-y-4 xl:col-span-8">
          <div class="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
            <input
              v-model="kataKunci"
              type="search"
              placeholder="Cari tiket, pelapor, kategori, atau lokasi..."
              class="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white"
            />
            <button
              v-for="tab in (['SEMUA', 'BARU', 'DIPROSES', 'SELESAI', 'DITOLAK'] as const)"
              :key="tab"
              type="button"
              class="rounded-xl border px-3 py-1.5 text-xs font-bold"
              :class="filterStatus === tab ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-800 text-slate-300'"
              @click="filterStatus = tab"
            >
              {{ tab }}
            </button>
            <button
              type="button"
              class="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200"
              :disabled="sedangMemuat"
              @click="muatUlang"
            >
              {{ sedangMemuat ? "Memuat..." : "Refresh" }}
            </button>
          </div>

          <div class="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90">
            <div class="overflow-x-auto">
              <table class="w-full text-left text-sm">
                <thead class="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th class="px-4 py-3">Tiket & Waktu</th>
                    <th class="px-4 py-3">Laporan & Pelapor</th>
                    <th class="px-4 py-3">Lokasi & GPS</th>
                    <th class="px-4 py-3">Penanganan</th>
                    <th class="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-800/80">
                  <tr
                    v-for="item in daftarTersaring"
                    :key="item.id"
                    class="cursor-pointer hover:bg-slate-800/60"
                    :class="laporanTerpilihId === item.id ? 'bg-indigo-950/50' : ''"
                    @click="pilihLaporan(item)"
                  >
                    <td class="px-4 py-3 align-top">
                      <div class="font-extrabold text-amber-300">{{ item.nomor_tiket }}</div>
                      <div class="text-xs text-slate-400">{{ item.dibuat_pada }}</div>
                    </td>
                    <td class="px-4 py-3 align-top">
                      <div class="font-bold text-white">{{ item.kategori }}</div>
                      <div class="text-xs text-slate-300">{{ item.pelapor_nama }} · {{ item.pelapor_telepon }}</div>
                    </td>
                    <td class="px-4 py-3 align-top">
                      <div class="text-xs text-slate-200">{{ item.lokasi_teks }}</div>
                      <button
                        v-if="item.lat !== undefined && item.lng !== undefined"
                        type="button"
                        class="mt-1 text-[11px] font-semibold text-sky-300 hover:underline"
                        @click.stop="salinKoordinat(item)"
                      >
                        {{ item.lat.toFixed(4) }}, {{ item.lng.toFixed(4) }} (Salin)
                      </button>
                    </td>
                    <td class="px-4 py-3 align-top text-xs text-slate-300">
                      {{ item.unit_ditugaskan || "Menunggu unit" }}
                    </td>
                    <td class="px-4 py-3 align-top">
                      <span class="inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold" :class="badgeClass(item.status)">
                        {{ item.status }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <aside class="xl:col-span-4">
          <div class="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
            <p class="text-[11px] font-bold uppercase tracking-wider text-amber-300">Kendali Penanganan</p>
            <h3 class="text-base font-extrabold text-white">Disposisi Laporan</h3>
            <template v-if="laporanTerpilih">
              <div class="mt-3 space-y-1 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
                <p><span class="font-bold text-white">Tiket:</span> {{ laporanTerpilih.nomor_tiket }}</p>
                <p><span class="font-bold text-white">Lokasi:</span> {{ laporanTerpilih.lokasi_teks }}</p>
              </div>
              <div class="mt-3 space-y-2.5">
                <label class="block text-xs font-bold text-slate-300">
                  Unit Ditugaskan
                  <input v-model="unitInput" type="text" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                </label>
                <label class="block text-xs font-bold text-slate-300">
                  Catatan Penanganan
                  <textarea v-model="catatanInput" rows="3" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                </label>
              </div>
              <div class="mt-3 grid grid-cols-2 gap-2">
                <button type="button" class="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500" @click="ubahStatus('DIPROSES')">Proses</button>
                <button type="button" class="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500" @click="ubahStatus('SELESAI')">Selesai</button>
                <button type="button" class="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400" @click="ubahStatus('BARU')">Tandai Baru</button>
                <button type="button" class="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500" @click="ubahStatus('DITOLAK')">Tolak / Hoax</button>
              </div>
              <p v-if="pesanStatus" class="mt-3 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-amber-200">{{ pesanStatus }}</p>
            </template>
          </div>
        </aside>
      </div>
    </section>

    <!-- LAPORAN: Berita Acara Kejadian Lapangan (Ketua Tim + Real-Time Pejabat + Filter Periode + Email/WA) -->
    <section v-else-if="activeMenu === 'laporan'" class="space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-base font-extrabold text-white">Berita Acara Kejadian Lapangan</h2>
            <span class="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
              Akses Real-Time Pejabat Berwenang
            </span>
          </div>
          <p class="text-xs text-slate-400">Disusun oleh Ketua Tim dan siap dikirim ke Pimpinan via Email atau WhatsApp</p>
        </div>

        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="p in (['harian', 'mingguan', 'bulanan', 'tahunan'] as const)"
            :key="p"
            type="button"
            class="rounded-xl border px-3 py-1.5 text-xs font-bold capitalize"
            :class="periodeBA === p ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-800 text-slate-300'"
            @click="periodeBA = p"
          >
            {{ p }}
          </button>
        </div>
      </div>

      <div class="grid gap-5 xl:grid-cols-12">
        <div class="space-y-4 xl:col-span-7">
          <div class="space-y-3">
            <div
              v-for="ba in baTersaring"
              :key="ba.id"
              class="cursor-pointer rounded-2xl border p-4 transition"
              :class="baAktif?.id === ba.id ? 'border-amber-400 bg-slate-900' : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'"
              @click="baTerpilihId = ba.id"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-amber-300">{{ ba.nomor_ba }}</span>
                <span class="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-300">
                  {{ ba.periode }} · {{ ba.tanggal }}
                </span>
              </div>
              <p class="mt-1 text-sm font-bold text-white">{{ ba.lokasi }} — {{ ba.ketua_tim }}</p>
              <p class="mt-1 text-xs text-slate-300">{{ ba.kronologi }}</p>
            </div>
          </div>

          <!-- Form Pembuatan Berita Acara oleh Ketua Tim -->
          <div class="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
            <h3 class="text-sm font-extrabold text-white">Buat Berita Acara Baru (Ketua Tim)</h3>
            <div class="mt-3 grid gap-3 sm:grid-cols-2">
              <label class="text-xs font-bold text-slate-300">
                Ketua Tim
                <input v-model="ketuaTimBaru" type="text" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label class="text-xs font-bold text-slate-300">
                Nomor Tiket Laporan
                <input v-model="nomorTiketBaru" type="text" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label class="text-xs font-bold text-slate-300 sm:col-span-2">
                Lokasi Kejadian
                <input v-model="lokasiBaBaru" type="text" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label class="text-xs font-bold text-slate-300 sm:col-span-2">
                Kronologi Kejadian
                <textarea v-model="kronologiBaBaru" rows="2" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label class="text-xs font-bold text-slate-300 sm:col-span-2">
                Tindakan & Penanganan Lapangan
                <textarea v-model="tindakanBaBaru" rows="2" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
            </div>
            <button
              type="button"
              class="mt-4 rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              @click="simpanBeritaAcara"
            >
              Terbitkan Berita Acara (Real-Time)
            </button>
          </div>
        </div>

        <!-- Panel Kirim ke Pimpinan (Email & WhatsApp) -->
        <aside class="xl:col-span-5">
          <div class="rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
            <p class="text-[11px] font-bold uppercase tracking-wider text-amber-300">Distribusi Pimpinan</p>
            <h3 class="text-base font-extrabold text-white">Kirim Laporan ke Pimpinan</h3>
            <template v-if="baAktif">
              <div class="mt-3 space-y-2.5">
                <label class="block text-xs font-bold text-slate-300">
                  Email Pimpinan
                  <input v-model="emailPimpinan" type="email" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                </label>
                <label class="block text-xs font-bold text-slate-300">
                  Nomor WhatsApp Pimpinan
                  <input v-model="waPimpinan" type="text" class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                </label>
              </div>
              <pre class="mt-3 max-h-60 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 text-[11px] text-slate-300">{{ formatRingkasanPimpinan(baAktif) }}</pre>
              <div class="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  class="rounded-xl bg-emerald-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-500"
                  @click="kirimViaWhatsApp(baAktif)"
                >
                  Kirim via WhatsApp
                </button>
                <button
                  type="button"
                  class="rounded-xl bg-sky-600 px-3 py-2.5 text-xs font-extrabold text-white hover:bg-sky-500"
                  @click="kirimViaEmail(baAktif)"
                >
                  Kirim via Email
                </button>
              </div>
            </template>
          </div>
        </aside>
      </div>
    </section>

    <!-- PERSONIL: Daftar Nama Personil & Daftar Piket (Admin Aplikasi, Ketua Tim, Anggota) -->
    <section v-else class="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/90 p-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-base font-extrabold text-white">Daftar Personil & Jadwal Piket</h2>
          <p class="text-xs text-slate-400">Pembagian tugas Admin Aplikasi, Ketua Tim, dan Anggota posko</p>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <button
            v-for="peran in (['SEMUA', 'Admin Aplikasi', 'Ketua Tim', 'Anggota'] as const)"
            :key="peran"
            type="button"
            class="rounded-xl border px-3 py-1.5 text-xs font-bold"
            :class="filterPeranPiket === peran ? 'border-amber-400 bg-amber-400 text-slate-950' : 'border-slate-700 bg-slate-800 text-slate-300'"
            @click="filterPeranPiket = peran"
          >
            {{ peran }}
          </button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th class="py-2.5 pr-4">Nama Personil</th>
              <th class="py-2.5 pr-4">Peran Piket</th>
              <th class="py-2.5 pr-4">Regu / Shift</th>
              <th class="py-2.5 pr-4">Posko</th>
              <th class="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/80">
            <tr v-for="person in personilTersaring" :key="person.nama">
              <td class="py-3 pr-4 font-bold text-white">{{ person.nama }}</td>
              <td class="py-3 pr-4 text-amber-300">{{ person.peran }}</td>
              <td class="py-3 pr-4 text-slate-300">{{ person.regu }}</td>
              <td class="py-3 pr-4 text-slate-300">{{ person.posko }}</td>
              <td class="py-3">
                <span class="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                  {{ person.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
