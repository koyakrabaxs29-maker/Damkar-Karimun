// [Oultra29] Composable GPS otomatis & wajib aktif untuk Modul Pelapor Damkar Karimun
import { computed, onBeforeUnmount, onMounted, reactive } from "vue";
import { translateKey } from "../../../i18n";

export const MAX_GPS_ACCURACY_METERS = 100;

export interface PelaporGpsState {
  loading: boolean;
  ready: boolean;
  watching: boolean;
  permissionState: "prompt" | "granted" | "denied" | "unsupported";
  errorMessage: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  isMockLocation: boolean;
  capturedAt: string;
}

export function usePelaporGps(autoStart = true) {
  const gpsStatus = reactive<PelaporGpsState>({
    loading: false,
    ready: false,
    watching: false,
    permissionState: "prompt",
    errorMessage: "",
    latitude: null,
    longitude: null,
    accuracyMeters: null,
    isMockLocation: false,
    capturedAt: "",
  });

  let watchId: number | null = null;
  let requestSeq = 0;

  const isGpsValid = computed(
    () =>
      gpsStatus.ready &&
      gpsStatus.latitude !== null &&
      gpsStatus.longitude !== null &&
      gpsStatus.accuracyMeters !== null &&
      gpsStatus.accuracyMeters <= MAX_GPS_ACCURACY_METERS &&
      !gpsStatus.isMockLocation,
  );

  function formatGeoError(err: GeolocationPositionError): string {
    if (err.code === err.PERMISSION_DENIED) {
      gpsStatus.permissionState = "denied";
      return "Akses GPS/Lokasi ditolak. Aktifkan izin lokasi di browser/perangkat lalu coba lagi sebelum mengirim laporan.";
    }
    if (err.code === err.POSITION_UNAVAILABLE) {
      return "Posisi GPS tidak tersedia saat ini. Pastikan layanan lokasi aktif dan coba di area terbuka.";
    }
    return translateKey('pelapor.gpsTimeoutFallback');
  }

  function applyPosition(pos: GeolocationPosition, seq: number): void {
    if (seq !== requestSeq) return;

    const acc = pos.coords.accuracy;
    const suspiciousMock =
      acc === 0 || (pos.coords.altitudeAccuracy === 0 && acc < 0.5);

    gpsStatus.permissionState = "granted";
    gpsStatus.latitude = pos.coords.latitude;
    gpsStatus.longitude = pos.coords.longitude;
    gpsStatus.accuracyMeters = Number(acc.toFixed(1));
    gpsStatus.isMockLocation = suspiciousMock;
    gpsStatus.capturedAt = new Date(pos.timestamp || Date.now()).toISOString();
    gpsStatus.ready = true;
    gpsStatus.loading = false;

    if (suspiciousMock) {
      gpsStatus.errorMessage =
        "Terdeteksi indikasi Fake GPS / lokasi tidak valid. Nonaktifkan aplikasi mock GPS untuk mengirim laporan.";
    } else if (gpsStatus.accuracyMeters > MAX_GPS_ACCURACY_METERS) {
      gpsStatus.errorMessage = `Akurasi GPS ${gpsStatus.accuracyMeters} m (wajib <= ${MAX_GPS_ACCURACY_METERS} m). Pindah ke area terbuka atau tekan Refresh GPS.`;
    } else {
      gpsStatus.errorMessage = "";
    }
  }

  async function syncPermissionState(): Promise<void> {
    if (
      typeof navigator === "undefined" ||
      !navigator.permissions ||
      typeof navigator.permissions.query !== "function"
    ) {
      gpsStatus.permissionState = "unsupported";
      return;
    }

    try {
      const status = await navigator.permissions.query({ name: "geolocation" });
      gpsStatus.permissionState = status.state;
      status.onchange = () => {
        gpsStatus.permissionState = status.state;
        if (status.state === "granted") {
          startTracking();
        }
      };
    } catch {
      gpsStatus.permissionState = "unsupported";
    }
  }

  function stopTracking(): void {
    if (
      watchId !== null &&
      typeof navigator !== "undefined" &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchId);
      watchId = null;
    }
    gpsStatus.watching = false;
  }

  function requestSingleFix(seq: number, highAccuracy: boolean): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        gpsStatus.loading = false;
        gpsStatus.ready = false;
        gpsStatus.errorMessage = "Perangkat/browser tidak mendukung GPS.";
        resolve(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          applyPosition(pos, seq);
          resolve(true);
        },
        (err) => {
          if (seq !== requestSeq) {
            resolve(false);
            return;
          }
          if (err.code === err.TIMEOUT && highAccuracy) {
            navigator.geolocation.getCurrentPosition(
              (fallbackPos) => {
                applyPosition(fallbackPos, seq);
                resolve(true);
              },
              (fallbackErr) => {
                if (seq !== requestSeq) {
                  resolve(false);
                  return;
                }
                gpsStatus.loading = false;
                gpsStatus.ready = false;
                gpsStatus.errorMessage = formatGeoError(fallbackErr);
                resolve(false);
              },
              { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 },
            );
            return;
          }

          gpsStatus.loading = false;
          gpsStatus.ready = false;
          gpsStatus.errorMessage = formatGeoError(err);
          resolve(false);
        },
        {
          enableHighAccuracy: highAccuracy,
          timeout: highAccuracy ? 20000 : 15000,
          maximumAge: highAccuracy ? 5000 : 60000,
        },
      );
    });
  }

  function startTracking(): void {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      gpsStatus.loading = false;
      gpsStatus.ready = false;
      gpsStatus.errorMessage = "Perangkat/browser tidak mendukung GPS.";
      return;
    }

    stopTracking();
    const seq = ++requestSeq;
    gpsStatus.loading = true;
    gpsStatus.errorMessage = "";

    void requestSingleFix(seq, true);

    watchId = navigator.geolocation.watchPosition(
      (pos) => applyPosition(pos, seq),
      (err) => {
        if (seq !== requestSeq) return;
        if (err.code === err.PERMISSION_DENIED) {
          gpsStatus.loading = false;
          gpsStatus.ready = false;
          gpsStatus.latitude = null;
          gpsStatus.longitude = null;
          gpsStatus.accuracyMeters = null;
        }
        gpsStatus.errorMessage = formatGeoError(err);
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 },
    );
    gpsStatus.watching = watchId !== null;
  }

  async function requireValidGpsBeforeSubmit(): Promise<boolean> {
    await syncPermissionState();
    if (isGpsValid.value) {
      return true;
    }

    const seq = ++requestSeq;
    gpsStatus.loading = true;
    gpsStatus.errorMessage =
      "Mengaktifkan dan memverifikasi akses GPS terakhir sebelum mengirim laporan...";

    const gotFix = await requestSingleFix(seq, true);
    if (!gotFix) {
      return false;
    }

    if (!gpsStatus.watching) {
      startTracking();
    }

    return isGpsValid.value;
  }

  onMounted(() => {
    if (!autoStart) return;
    void syncPermissionState().then(() => startTracking());
  });

  onBeforeUnmount(() => {
    requestSeq++;
    stopTracking();
  });

  return {
    gpsStatus,
    isGpsValid,
    ambilLokasiGps: startTracking,
    stopTracking,
    syncPermissionState,
    requireValidGpsBeforeSubmit,
  };
}