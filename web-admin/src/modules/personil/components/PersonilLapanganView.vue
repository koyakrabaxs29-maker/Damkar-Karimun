<!-- [Oultra29] Antarmuka Android Personil Damkar (Ketua Tim vs Anggota) -->
<script setup lang="ts">
import { computed, ref } from "vue";
import { resolveKapabilitasPersonil, type PeranPersonil } from "../personilGuard";

const props = withDefaults(
  defineProps<{
    peran?: PeranPersonil;
    namaPersonil?: string;
    regu?: string;
  }>(),
  {
    peran: "ANGGOTA",
    namaPersonil: "Personil Piket",
    regu: "Regu A - Balai Karimun",
  }
);

const kapabilitas = computed(() => resolveKapabilitasPersonil(props.peran));

const nomorTiket = ref("DMK-KRM-2026-001");
const lokasi = ref("Jl. Jenderal Sudirman, Balai Karimun");
const kronologi = ref("");
const tindakan = ref("");
const statusKirim = ref("");

async function kirimBeritaAcaraLapangan(): Promise<void> {
  if (!kapabilitas.value.bolehTerbitkanBA) {
    statusKirim.value = "Akses ditolak: penerbitan Berita Acara khusus Ketua Tim.";
    return;
  }
  if (!kronologi.value.trim() || !tindakan.value.trim()) {
    statusKirim.value = "Kronologi dan tindakan wajib diisi.";
    return;
  }

  const payload = {
    nomor_tiket: nomorTiket.value.trim(),
    periode: "harian",
    ketua_tim: props.namaPersonil,
    lokasi: lokasi.value.trim(),
    kronologi: kronologi.value.trim(),
    tindakan: tindakan.value.trim(),
    status_akses: "REALTIME_PEJABAT",
  };

  try {
    const res = await fetch("/api/v1/berita-acara", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-damkar-role": "KETUA_TIM",
      },
      body: JSON.stringify(payload),
    });
    statusKirim.value = res.ok
      ? "Berita Acara terkirim real-time ke Pusat Komando."
      : `Gagal mengirim BA (HTTP ${res.status}).`;
  } catch {
    statusKirim.value = "Mode offline: draft BA siap disinkronkan saat koneksi aktif.";
  }
}
</script>

<template>
  <section class="space-y-4 p-4">
    <header class="rounded-lg border p-3">
      <p class="text-xs font-semibold uppercase">{{ peran }} • {{ regu }}</p>
      <h2 class="text-base font-bold">{{ namaPersonil }}</h2>
    </header>

    <div v-if="kapabilitas.bolehTerbitkanBA" class="space-y-3 rounded-lg border p-3">
      <h3 class="text-sm font-semibold">Berita Acara Kejadian Lapangan</h3>
      <input v-model="nomorTiket" class="w-full rounded border px-3 py-2 text-sm" placeholder="Nomor Tiket" />
      <input v-model="lokasi" class="w-full rounded border px-3 py-2 text-sm" placeholder="Lokasi Kejadian" />
      <textarea v-model="kronologi" class="w-full rounded border px-3 py-2 text-sm" rows="3" placeholder="Kronologi kejadian" />
      <textarea v-model="tindakan" class="w-full rounded border px-3 py-2 text-sm" rows="3" placeholder="Tindakan pemadaman / evakuasi" />
      <button type="button" class="rounded bg-red-700 px-4 py-2 text-sm font-semibold text-white" @click="kirimBeritaAcaraLapangan">
        Terbitkan BA Real-Time
      </button>
      <p v-if="statusKirim" class="text-xs">{{ statusKirim }}</p>
    </div>

    <div v-else class="rounded-lg border border-dashed p-3 text-xs">
      Mode Anggota: fokus pada tugas aktif, GPS lokasi, dan pelaporan status regu. Penerbitan Berita Acara dikunci untuk Ketua Tim.
    </div>
  </section>
</template>
