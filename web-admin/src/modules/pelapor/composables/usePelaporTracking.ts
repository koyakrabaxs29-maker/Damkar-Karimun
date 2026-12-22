// [Oultra29] Pelacakan proses penanganan & ETA berbasis GPS Ketua Tim on-duty (daftar piket admin)
import { computed, onBeforeUnmount, ref } from "vue";

export type TahapPenanganan =
  | "DITERIMA"
  | "DIVERIFIKASI"
  | "DISPATCH"
  | "DALAM_PERJALANAN"
  | "TIBA_DI_LOKASI";

export interface KetuaTimOnDuty {
  nama: string;
  regu: string;
  jabatan: "Ketua Tim";
  lat: number | null;
  lng: number | null;
  akurasiMeter: number | null;
  terakhirAktif: string | null;
}

export interface TrackingArmadaSnapshot {
  reportId: string;
  tahap: TahapPenanganan;
  namaPosko: string;
  kodeUnit: string;
  ketuaTim: KetuaTimOnDuty;
  jarakKm: number | null;
  etaMenitMin: number | null;
  etaMenitMax: number | null;
  sumberEta: "GPS_KETUA_TIM" | "ESTIMASI_POSKO" | "MENUNGGU_PIKET";
  catatanPetugas: string;
  diperbaruiPada: string;
}

// Koordinat acuan Komplek Perkantoran Gedung Bukit Karya, Kec. Meral, Karimun
export const POSKO_MERAL_COORDS = {
  lat: 0.9965,
  lng: 103.4045,
};

const TAHAP_ORDER: TahapPenanganan[] = [
  "DITERIMA",
  "DIVERIFIKASI",
  "DISPATCH",
  "DALAM_PERJALANAN",
  "TIBA_DI_LOKASI",
];

function hitungJarakKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Number((2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function hitungRentangEta(jarakKm: number): { min: number; max: number } {
  const estimasiMenit = Math.max(4, Math.round(((jarakKm * 1.35) / 32) * 60) + 3);
  return {
    min: Math.max(3, estimasiMenit - 2),
    max: estimasiMenit + 4,
  };
}

export function usePelaporTracking() {
  const tracking = ref<TrackingArmadaSnapshot | null>(null);
  const loading = ref(false);
  const errorMsg = ref("");

  let pollTimer: number | null = null;
  let activeReportId = "";
  let pelaporCoords: { lat: number | null; lng: number | null } = { lat: null, lng: null };

  const tahapIndex = computed(() => {
    if (!tracking.value) return -1;
    return TAHAP_ORDER.indexOf(tracking.value.tahap);
  });

  function stopPolling(): void {
    if (pollTimer !== null && typeof window !== "undefined") {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  }

  function mulaiDariLaporan(
    reportId: string,
    targetLat: number | null,
    targetLng: number | null,
    intervalMs = 10000,
  ): void {
    activeReportId = reportId;
    pelaporCoords = { lat: targetLat, lng: targetLng };
    errorMsg.value = "";

    let jarakKm: number | null = null;
    let etaMin: number | null = null;
    let etaMax: number | null = null;
    let sumberEta: TrackingArmadaSnapshot["sumberEta"] = "MENUNGGU_PIKET";

    if (targetLat !== null && targetLng !== null) {
      jarakKm = hitungJarakKm(
        POSKO_MERAL_COORDS.lat,
        POSKO_MERAL_COORDS.lng,
        targetLat,
        targetLng,
      );
      const eta = hitungRentangEta(jarakKm);
      etaMin = eta.min;
      etaMax = eta.max;
      sumberEta = "ESTIMASI_POSKO";
    }

    tracking.value = {
      reportId,
      tahap: "DITERIMA",
      namaPosko: "Posko Induk Meral (Bukit Karya)",
      kodeUnit: "Regu Piket Aktif",
      ketuaTim: {
        nama: "Menunggu sinkronisasi piket",
        regu: "Piket Meral",
        jabatan: "Ketua Tim",
        lat: POSKO_MERAL_COORDS.lat,
        lng: POSKO_MERAL_COORDS.lng,
        akurasiMeter: null,
        terakhirAktif: null,
      },
      jarakKm,
      etaMenitMin: etaMin,
      etaMenitMax: etaMax,
      sumberEta,
      catatanPetugas:
        "Laporan diterima. Sistem menghubungkan ke GPS Ketua Tim yang sedang on duty.",
      diperbaruiPada: new Date().toISOString(),
    };

    stopPolling();
    void refreshTracking(reportId);
    if (typeof window !== "undefined") {
      pollTimer = window.setInterval(() => {
        void refreshTracking(activeReportId);
      }, intervalMs);
    }
  }

  async function refreshTracking(reportId?: string): Promise<void> {
    const id = (reportId || activeReportId || tracking.value?.reportId || "").trim();
    if (!id) return;

    activeReportId = id;
    loading.value = true;
    errorMsg.value = "";

    try {
      const res = await fetch(
        `/api/v1/warga/laporan/${encodeURIComponent(id)}/on-duty-tracking`,
        { headers: { Accept: "application/json" } },
      );

      if (!res.ok) {
        if (res.status === 404) {
          errorMsg.value =
            "Menunggu GPS Ketua Tim on duty dari jadwal piket admin; estimasi awal posko tetap aktif.";
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }

      const data = (await res.json()) as Partial<TrackingArmadaSnapshot>;
      const ketuaLat = data.ketuaTim?.lat ?? null;
      const ketuaLng = data.ketuaTim?.lng ?? null;

      let jarakKm = typeof data.jarakKm === "number" ? data.jarakKm : tracking.value?.jarakKm ?? null;
      if (
        ketuaLat !== null &&
        ketuaLng !== null &&
        pelaporCoords.lat !== null &&
        pelaporCoords.lng !== null
      ) {
        jarakKm = hitungJarakKm(ketuaLat, ketuaLng, pelaporCoords.lat, pelaporCoords.lng);
      }

      const etaFallback = jarakKm !== null ? hitungRentangEta(jarakKm) : { min: null, max: null };
      const tahapValid =
        data.tahap && TAHAP_ORDER.includes(data.tahap)
          ? data.tahap
          : tracking.value?.tahap ?? "DIVERIFIKASI";

      tracking.value = {
        reportId: id,
        tahap: tahapValid,
        namaPosko: data.namaPosko || "Posko Induk Meral (Bukit Karya)",
        kodeUnit: data.kodeUnit || "Unit Damkar On Duty",
        ketuaTim: {
          nama: data.ketuaTim?.nama || "Ketua Tim Piket",
          regu: data.ketuaTim?.regu || "Regu Aktif",
          jabatan: "Ketua Tim",
          lat: ketuaLat,
          lng: ketuaLng,
          akurasiMeter: data.ketuaTim?.akurasiMeter ?? null,
          terakhirAktif: data.ketuaTim?.terakhirAktif ?? new Date().toISOString(),
        },
        jarakKm,
        etaMenitMin:
          typeof data.etaMenitMin === "number" ? data.etaMenitMin : etaFallback.min,
        etaMenitMax:
          typeof data.etaMenitMax === "number" ? data.etaMenitMax : etaFallback.max,
        sumberEta:
          ketuaLat !== null && ketuaLng !== null ? "GPS_KETUA_TIM" : "ESTIMASI_POSKO",
        catatanPetugas:
          data.catatanPetugas || "Pergerakan dipantau langsung melalui GPS Ketua Tim on duty.",
        diperbaruiPada: data.diperbaruiPada || new Date().toISOString(),
      };
    } catch {
      errorMsg.value =
        "Sinkronisasi GPS Ketua Tim sementara tertunda; menampilkan posisi terakhir.";
    } finally {
      loading.value = false;
    }
  }

  onBeforeUnmount(() => {
    stopPolling();
  });

  return {
    tracking,
    loading,
    errorMsg,
    tahapIndex,
    mulaiDariLaporan,
    refreshTracking,
    stopPolling,
  };
}