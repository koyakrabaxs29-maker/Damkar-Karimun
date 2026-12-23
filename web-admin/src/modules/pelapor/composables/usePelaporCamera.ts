// [Oultra29] Tangkap foto kamera HP & burn-in koordinat GPS + tanggal/waktu
import { onBeforeUnmount, ref } from "vue";
import type { PelaporGpsState } from "./usePelaporGps";

export const MAX_BUKTI_FOTO = 3;

export interface FotoBuktiItem {
  id: string;
  fileName: string;
  previewUrl: string;
  sizeBytes: number;
  capturedAt: string;
  latitude: number | null;
  longitude: number | null;
  accuracyMeters: number | null;
  isMockLocation: boolean;
  watermarkApplied: boolean;
}

function formatTimestampId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Gagal memuat gambar: ${file.name}`));
    };
    img.src = url;
  });
}

async function stampPhotoWithCanvas(
  file: File,
  gps: PelaporGpsState,
  capturedAt: string,
): Promise<{ dataUrl: string; sizeBytes: number; watermarkApplied: boolean }> {
  const img = await loadImageFromFile(file);
  const maxWidth = 1280;
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D tidak tersedia di perangkat ini.");
  }

  ctx.drawImage(img, 0, 0, width, height);

  const lines = [
    "DAMKAR KARIMUN - BUKTI LAPANGAN",
    `Waktu: ${formatTimestampId(capturedAt)}`,
    gps.latitude !== null && gps.longitude !== null
      ? `GPS: ${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)} (±${gps.accuracyMeters ?? "?"}m)`
      : "GPS: BELUM TERKUNCI",
  ];

  const pad = Math.max(12, Math.round(width * 0.015));
  const fontSize = Math.max(13, Math.round(width * 0.02));
  const lineHeight = Math.round(fontSize * 1.35);
  const boxHeight = lines.length * lineHeight + pad * 1.4;

  ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
  ctx.fillRect(0, height - boxHeight, width, boxHeight);

  ctx.fillStyle = "#fef3c7";
  ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
  lines.forEach((line, idx) => {
    const y = height - boxHeight + pad + (idx + 1) * lineHeight - lineHeight * 0.25;
    ctx.fillText(line, pad, y);
  });

  const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
  const approxBytes = Math.round((dataUrl.length * 3) / 4);

  return {
    dataUrl,
    sizeBytes: approxBytes || file.size,
    watermarkApplied: true,
  };
}

export function usePelaporCamera() {
  const photos = ref<FotoBuktiItem[]>([]);
  const processing = ref(false);
  const cameraError = ref("");

  async function addFilesFromCamera(
    fileList: FileList | null,
    gps: PelaporGpsState,
    ensureGps?: () => Promise<boolean>,
  ): Promise<void> {
    cameraError.value = "";
    if (!fileList || fileList.length === 0) return;

    const remaining = MAX_BUKTI_FOTO - photos.value.length;
    if (remaining <= 0) {
      cameraError.value = `Maksimal ${MAX_BUKTI_FOTO} foto bukti. Hapus salah satu foto untuk mengganti.`;
      return;
    }

    if (ensureGps && (gps.latitude === null || gps.longitude === null)) {
      await ensureGps();
    }

    processing.value = true;
    try {
      const selected = Array.from(fileList).slice(0, remaining);
      for (const file of selected) {
        if (!file.type.startsWith("image/")) continue;
        const capturedAt = new Date().toISOString();
        const stamped = await stampPhotoWithCanvas(file, gps, capturedAt);

        photos.value.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          fileName: file.name.replace(/\.[^.]+$/, "") + "-stamped.jpg",
          previewUrl: stamped.dataUrl,
          sizeBytes: stamped.sizeBytes,
          capturedAt,
          latitude: gps.latitude,
          longitude: gps.longitude,
          accuracyMeters: gps.accuracyMeters,
          isMockLocation: gps.isMockLocation,
          watermarkApplied: stamped.watermarkApplied,
        });
      }
    } catch (err) {
      cameraError.value =
        err instanceof Error ? err.message : "Gagal memproses foto kamera.";
    } finally {
      processing.value = false;
    }
  }

  function removePhoto(id: string): void {
    photos.value = photos.value.filter((p) => p.id !== id);
  }

  function clearPhotos(): void {
    photos.value = [];
    cameraError.value = "";
  }

  onBeforeUnmount(() => {
    clearPhotos();
  });

  return {
    photos,
    processing,
    cameraError,
    addFilesFromCamera,
    removePhoto,
    clearPhotos,
  };
}