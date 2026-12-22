<script setup lang="ts">
// [Oultra29] Panel proses penanganan, ETA, dan lintasan gerak GPS Ketua Tim on duty
import { computed } from "vue";
import { usePelaporTracking } from "../composables/usePelaporTracking";
type PelaporTrackingState = NonNullable<ReturnType<typeof usePelaporTracking>["tracking"]["value"]>;

const props = defineProps<{
  tracking: PelaporTrackingState | null;
  tahapIndex: number;
  loading: boolean;
  errorMsg: string;
  pelaporLat?: number | null;
  pelaporLng?: number | null;
}>();

const emit = defineEmits<{
  (e: "refresh"): void;
}>();

const TAHAPAN = [
  "Laporan Diterima",
  "Verifikasi Piket",
  "Armada Meluncur",
  "Menuju Lokasi",
  "Tiba / Penanganan",
];

// Acuan Posko Induk Meral, Kabupaten Karimun
const POSKO_LAT = 0.9912;
const POSKO_LNG = 103.4285;

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const petugasLat = computed(() => props.tracking?.ketuaTim?.lat ?? POSKO_LAT);
const petugasLng = computed(() => props.tracking?.ketuaTim?.lng ?? POSKO_LNG);

const targetLat = computed(() => props.pelaporLat ?? 0.9865);
const targetLng = computed(() => props.pelaporLng ?? 103.435);

const jarakKm = computed(() =>
  haversineKm(petugasLat.value, petugasLng.value, targetLat.value, targetLng.value)
);

const progressPct = computed(() => {
  const total = haversineKm(POSKO_LAT, POSKO_LNG, targetLat.value, targetLng.value);
  if (total <= 0.05) return 100;
  const done = Math.max(0, Math.min(1, 1 - jarakKm.value / total));
  const byStage = Math.min(1, Math.max(0, props.tahapIndex / (TAHAPAN.length - 1)));
  return Math.round(Math.max(done, byStage * 0.65) * 100);
});

const markerX = computed(() => 48 + (progressPct.value / 100) * 304);
const markerY = computed(() => {
  const t = progressPct.value / 100;
  return 68 - Math.sin(t * Math.PI) * 26;
});
</script>

<template>
  <section
    class="mt-6 rounded-2xl border border-slate-200 bg-slate-50/90 p-5 shadow-sm"
    aria-label="Pelacakan GPS Ketua Tim On Duty"
  >
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-red-700">
          Live GPS Ketua Tim On Duty
        </p>
        <h3 class="text-base font-bold text-slate-900">
          Proses Penanganan &amp; Pergerakan Armada Damkar Karimun
        </h3>
      </div>

      <button
        type="button"
        class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
        :disabled="loading || !tracking"
        @click="emit('refresh')"
      >
        {{ loading ? "Memperbarui..." : "Refresh GPS" }}
      </button>
    </div>

    <div
      v-if="!tracking"
      class="mt-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-600"
    >
      <p class="font-semibold text-slate-800">Siap melacak pergerakan Ketua Tim piket aktif</p>
      <p class="mt-1 text-xs text-slate-500">
        Kirim formulir laporan di atas untuk mengunci koordinat kejadian dan memulai pemantauan
        posisi GPS Ketua Tim beserta estimasi tiba (ETA) secara otomatis.
      </p>
    </div>

    <template v-else>
      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        <div class="rounded-xl border border-slate-200 bg-white p-3">
          <p class="text-[11px] font-medium text-slate-500">Ketua Tim On Duty</p>
          <p class="mt-0.5 text-sm font-bold text-slate-900">
            {{ tracking.ketuaTim?.nama || "Menunggu Penugasan" }}
          </p>
          <p class="text-xs text-slate-600">
            Regu: {{ tracking.ketuaTim?.regu || "Piket Utama" }}
          </p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-3">
          <p class="text-[11px] font-medium text-slate-500">Unit &amp; Jarak Tersisa</p>
          <p class="mt-0.5 text-sm font-bold text-slate-900">
            {{ tracking.kodeUnit || tracking.namaPosko || "Armada Posko Meral" }}
          </p>
          <p class="text-xs text-slate-600">~{{ jarakKm.toFixed(1) }} km dari lokasi</p>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-3">
          <p class="text-[11px] font-medium text-slate-500">Estimasi Ketibaan (ETA)</p>
          <p class="mt-0.5 text-sm font-bold text-red-700">
            {{ (tracking as Record<string, unknown>).etaText || (tracking as Record<string, unknown>).etaRentang || "Menghitung ETA..." }}
          </p>
          <p class="text-xs text-slate-500">
            Update: {{ tracking.diperbaruiPada || tracking.ketuaTim?.terakhirAktif || "Live" }}
          </p>
        </div>
      </div>

      <!-- Lintasan gerak GPS Ketua Tim -->
      <div class="mt-4 rounded-xl border border-slate-200 bg-white p-3">
        <div class="mb-2 flex items-center justify-between text-xs text-slate-600">
          <span>Posko Induk Meral</span>
          <span class="font-semibold text-slate-800">Progres Lintasan: {{ progressPct }}%</span>
          <span>Lokasi Kejadian</span>
        </div>
        <svg viewBox="0 0 400 100" class="h-24 w-full overflow-visible" role="img" aria-label="Lintasan gerak petugas">
          <line x1="48" y1="68" x2="352" y2="68" stroke="#cbd5e1" stroke-width="3" stroke-dasharray="6 6" />
          <path
            :d="`M 48 68 Q 200 16 ${markerX} ${markerY}`"
            fill="none"
            stroke="#dc2626"
            stroke-width="3.5"
            stroke-linecap="round"
          />
          <circle cx="48" cy="68" r="6" fill="#0f172a" />
          <circle cx="352" cy="68" r="6" fill="#f59e0b" />
          <circle :cx="markerX" :cy="markerY" r="9" fill="#dc2626" fill-opacity="0.22" />
          <circle :cx="markerX" :cy="markerY" r="5.5" fill="#dc2626" />
        </svg>
        <p class="mt-1 font-mono text-[11px] text-slate-500">
          GPS Ketua Tim: {{ petugasLat.toFixed(5) }}, {{ petugasLng.toFixed(5) }} (Akurasi: {{ tracking.ketuaTim?.akurasiMeter ?? "-" }} m)
        </p>
      </div>

      <!-- 5 Tahap Penanganan -->
      <ol class="mt-4 grid gap-2 sm:grid-cols-5">
        <li
          v-for="(label, idx) in TAHAPAN"
          :key="label"
          class="rounded-lg border px-2.5 py-2 text-center text-xs font-semibold"
          :class="
            idx <= tahapIndex
              ? 'border-red-600 bg-red-50 text-red-800'
              : 'border-slate-200 bg-white text-slate-400'
          "
        >
          {{ idx + 1 }}. {{ label }}
        </li>
      </ol>

      <p v-if="errorMsg" class="mt-3 text-xs font-medium text-amber-700">
        {{ errorMsg }}
      </p>
    </template>
  </section>
</template>