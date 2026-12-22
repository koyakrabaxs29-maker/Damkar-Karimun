<!-- [Oultra29] Workspace Desktop Admin Utama Damkar Karimun -->
<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import {
  ambilDaftarLaporanAdmin,
  perbaruiStatusLaporanAdmin,
  simpanCacheLaporanAdmin,
  type LaporanMasukAdmin,
  type StatusLaporanAdmin,
} from "../services/adminLaporanService";

export type TabAdmin = "antrean" | "armada" | "arsip";

const props = withDefaults(
  defineProps<{
    activeTab?: TabAdmin;
  }>(),
  {
    activeTab: "antrean",
  }
);

const emit = defineEmits<{
  (e: "update:activeTab", tab: TabAdmin): void;
}>();

const daftarLaporan = ref<LaporanMasukAdmin[]>([]);
const sedangMemuat = ref(false);
const filterStatus = ref<"SEMUA" | StatusLaporanAdmin>("SEMUA");
const kataKunci = ref("");
const laporanTerpilihId = ref<string | null>(null);
const unitInput = ref("");
const catatanInput = ref("");
const pesanStatus = ref("");

const armadaPosko = [
  { unit: "Unit 01 Meral", posko: "Posko Induk Meral", status: "Meluncur", kapasitas: "5.000 L" },
  { unit: "Unit 02 Tebing", posko: "Posko Tebing", status: "Siaga", kapasitas: "4.000 L" },
  { unit: "Unit 03 Kundur", posko: "Posko Tanjung Batu", status: "Siaga", kapasitas: "3.500 L" },
  { unit: "Rescue 01", posko: "Tim Penyelamatan", status: "Siaga", kapasitas: "Evakuasi" },
];

const ringkasan = computed(() => {
  const rows = daftarLaporan.value;
  return {
    total: rows.length,
    baru: rows.filter((r) => r.status === "BARU").length,
    diproses: rows.filter((r) => r.status === "DIPROSES").length,
    selesai: rows.filter((r) => r.status === "SELESAI").length,
  };
});

const sumberTab = computed(() => {
  if (props.activeTab === "arsip") {
    return daftarLaporan.value.filter((r) => r.status === "SELESAI" || r.status === "DITOLAK");
  }
  return daftarLaporan.value;
});

const daftarTersaring = computed(() => {
  const q = kataKunci.value.trim().toLowerCase();
  return sumberTab.value.filter((item) => {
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

async function muatUlang(): Promise<void> {
  sedangMemuat.value = true;
  pesanStatus.value = "";
  try {
    const rows = await ambilDaftarLaporanAdmin();
    daftarLaporan.value = rows;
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
  await perbaruiStatusLaporanAdmin(
    target.id,
    statusBaru,
    target.unit_ditugaskan,
    target.catatan_admin
  );
  pesanStatus.value = `Tiket ${target.nomor_tiket} diperbarui ke ${statusBaru}.`;
}

async function salinKoordinat(item: LaporanMasukAdmin): Promise<void> {
  if (item.lat === undefined || item.lng === undefined) return;
  const teks = `${item.lat.toFixed(6)}, ${item.lng.toFixed(6)}`;
  try {
    await navigator.clipboard?.writeText(teks);
    pesanStatus.value = `Koordinat ${teks} disalin.`;
  } catch {
    pesanStatus.value = `Koordinat: ${teks}`;
  }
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
  <div class="space-y-5">
    <!-- Baris KPI Desktop -->
    <div class="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <div class="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Laporan</p>
        <p class="mt-1.5 text-3xl font-extrabold text-white">{{ ringkasan.total }}</p>
        <p class="mt-1 text-xs text-slate-400">Akumulasi posko & cache</p>
      </div>
      <div class="rounded-2xl border border-amber-500/30 bg-amber-950/30 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Menunggu Verifikasi</p>
        <p class="mt-1.5 text-3xl font-extrabold text-amber-200">{{ ringkasan.baru }}</p>
        <p class="mt-1 text-xs text-amber-200/70">Butuh respon cepat</p>
      </div>
      <div class="rounded-2xl border border-sky-500/30 bg-sky-950/30 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-sky-300">Dalam Penanganan</p>
        <p class="mt-1.5 text-3xl font-extrabold text-sky-200">{{ ringkasan.diproses }}</p>
        <p class="mt-1 text-xs text-sky-200/70">Armada aktif di lapangan</p>
      </div>
      <div class="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-4 shadow-sm">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Selesai / Tertangani</p>
        <p class="mt-1.5 text-3xl font-extrabold text-emerald-200">{{ ringkasan.selesai }}</p>
        <p class="mt-1 text-xs text-emerald-200/70">Tercatat di riwayat</p>
      </div>
    </div>

    <!-- Tab Armada -->
    <section
      v-if="activeTab === 'armada'"
      class="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-sm"
    >
      <div class="mb-4 flex items-center justify-between">
        <div>
          <h2 class="text-base font-extrabold text-white">Armada & Kesiapan Posko</h2>
          <p class="text-xs text-slate-400">Pemantauan unit pemadam dan penyelamatan Kabupaten Karimun</p>
        </div>
        <button
          type="button"
          class="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
          @click="emit('update:activeTab', 'antrean')"
        >
          Kembali ke Antrean
        </button>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-800 text-xs uppercase text-slate-400">
            <tr>
              <th class="py-2.5 pr-4">Unit</th>
              <th class="py-2.5 pr-4">Posko</th>
              <th class="py-2.5 pr-4">Kapasitas</th>
              <th class="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-800/80">
            <tr v-for="arm in armadaPosko" :key="arm.unit">
              <td class="py-3 pr-4 font-bold text-white">{{ arm.unit }}</td>
              <td class="py-3 pr-4 text-slate-300">{{ arm.posko }}</td>
              <td class="py-3 pr-4 text-slate-300">{{ arm.kapasitas }}</td>
              <td class="py-3">
                <span class="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                  {{ arm.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Workspace Antrean / Arsip -->
    <div v-else class="grid gap-5 xl:grid-cols-12">
      <div class="space-y-4 xl:col-span-8">
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
          <input
            v-model="kataKunci"
            type="search"
            placeholder="Cari nomor tiket, pelapor, kategori, atau lokasi..."
            class="min-w-[240px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              v-for="tab in (['SEMUA', 'BARU', 'DIPROSES', 'SELESAI', 'DITOLAK'] as const)"
              :key="tab"
              type="button"
              class="rounded-xl border px-3 py-1.5 text-xs font-bold transition"
              :class="
                filterStatus === tab
                  ? 'border-amber-400 bg-amber-400 text-slate-950'
                  : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
              "
              @click="filterStatus = tab"
            >
              {{ tab }}
            </button>
            <button
              type="button"
              class="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
              :disabled="sedangMemuat"
              @click="muatUlang"
            >
              {{ sedangMemuat ? "Memuat..." : "Refresh" }}
            </button>
          </div>
        </div>

        <div class="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/90 shadow-sm">
          <div class="overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="border-b border-slate-800 bg-slate-950/70 text-[11px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th class="px-4 py-3">Tiket & Waktu</th>
                  <th class="px-4 py-3">Kejadian & Pelapor</th>
                  <th class="px-4 py-3">Lokasi & GPS</th>
                  <th class="px-4 py-3">Unit</th>
                  <th class="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-800/80">
                <tr
                  v-for="item in daftarTersaring"
                  :key="item.id"
                  class="cursor-pointer transition hover:bg-slate-800/60"
                  :class="laporanTerpilihId === item.id ? 'bg-indigo-950/50' : ''"
                  @click="pilihLaporan(item)"
                >
                  <td class="px-4 py-3 align-top">
                    <div class="font-extrabold text-amber-300">{{ item.nomor_tiket }}</div>
                    <div class="text-xs text-slate-400">{{ item.dibuat_pada }}</div>
                  </td>
                  <td class="px-4 py-3 align-top">
                    <div class="font-bold text-white">{{ item.kategori }}</div>
                    <div class="text-xs text-slate-300">{{ item.pelapor_nama }} ? {{ item.pelapor_telepon }}</div>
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
                    {{ item.unit_ditugaskan || "Belum diatur" }}
                  </td>
                  <td class="px-4 py-3 align-top">
                    <span
                      class="inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
                      :class="badgeClass(item.status)"
                    >
                      {{ item.status }}
                    </span>
                  </td>
                </tr>
                <tr v-if="daftarTersaring.length === 0">
                  <td colspan="5" class="px-4 py-8 text-center text-sm text-slate-400">
                    Tidak ada laporan yang cocok dengan filter saat ini.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Inspector Disposisi -->
      <aside class="space-y-4 xl:col-span-4">
        <div class="rounded-2xl border border-slate-800 bg-slate-900/90 p-5 shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <p class="text-[11px] font-bold uppercase tracking-wider text-amber-300">Command Inspector</p>
              <h3 class="text-base font-extrabold text-white">Disposisi & Kendali Status</h3>
            </div>
          </div>

          <template v-if="laporanTerpilih">
            <div class="mt-4 space-y-1.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs text-slate-300">
              <p><span class="font-bold text-white">Tiket:</span> {{ laporanTerpilih.nomor_tiket }}</p>
              <p><span class="font-bold text-white">Kategori:</span> {{ laporanTerpilih.kategori }}</p>
              <p><span class="font-bold text-white">Pelapor:</span> {{ laporanTerpilih.pelapor_nama }} ({{ laporanTerpilih.pelapor_telepon }})</p>
              <p><span class="font-bold text-white">Lokasi:</span> {{ laporanTerpilih.lokasi_teks }}</p>
            </div>

            <div class="mt-4 space-y-3">
              <label class="block text-xs font-bold text-slate-300">
                Unit / Armada Ditugaskan
                <input
                  v-model="unitInput"
                  type="text"
                  placeholder="Contoh: Unit 01 Meral"
                  class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
              <label class="block text-xs font-bold text-slate-300">
                Catatan Komando
                <textarea
                  v-model="catatanInput"
                  rows="3"
                  placeholder="Instruksi lapangan, akses jalan, atau situasi terkini..."
                  class="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </label>
            </div>

            <div class="mt-4 grid grid-cols-2 gap-2">
              <button
                type="button"
                class="rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-500"
                @click="ubahStatus('DIPROSES')"
              >
                Proses
              </button>
              <button
                type="button"
                class="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                @click="ubahStatus('SELESAI')"
              >
                Selesai
              </button>
              <button
                type="button"
                class="rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400"
                @click="ubahStatus('BARU')"
              >
                Tandai Baru
              </button>
              <button
                type="button"
                class="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500"
                @click="ubahStatus('DITOLAK')"
              >
                Tolak / Hoax
              </button>
            </div>

            <p
              v-if="pesanStatus"
              class="mt-3 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-amber-200"
            >
              {{ pesanStatus }}
            </p>
          </template>
          <p v-else class="mt-4 text-xs text-slate-400">Pilih salah satu baris laporan untuk mengatur disposisi.</p>
        </div>
      </aside>
    </div>
  </div>
</template>
