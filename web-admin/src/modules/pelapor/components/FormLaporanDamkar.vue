<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { usePelaporGps } from "../composables/usePelaporGps";
import { usePelaporCamera } from "../composables/usePelaporCamera";
import KameraBuktiDamkar from "./KameraBuktiDamkar.vue";
import LanguageSwitcher from "../../../components/LanguageSwitcher.vue";
import { useAppLocale } from "../../../i18n";
import {
  PERINGATAN_UU_ITE_V1,
  type KategoriKejadian,
  type LaporanPengaduanPayload,
} from "../../../shared/types/laporan";

const { t } = useAppLocale();

const emit = defineEmits<{
  (e: "submit-laporan", payload: LaporanPengaduanPayload): void;
}>();

const kategoriOptions = computed<Array<{
  value: KategoriKejadian;
  label: string;
  short: string;
}>>(() => [
  {
    value: "KEBAKARAN_BANGUNAN",
    label: t("pelapor.categories.KEBAKARAN_BANGUNAN"),
    short: t("pelapor.categoriesShort.KEBAKARAN_BANGUNAN"),
  },
  {
    value: "KEBAKARAN_LAHAN",
    label: t("pelapor.categories.KEBAKARAN_LAHAN"),
    short: t("pelapor.categoriesShort.KEBAKARAN_LAHAN"),
  },
  {
    value: "KEBAKARAN_KENDARAAN",
    label: t("pelapor.categories.KEBAKARAN_KENDARAAN"),
    short: t("pelapor.categoriesShort.KEBAKARAN_KENDARAAN"),
  },
  {
    value: "EVAKUASI_HEWAN",
    label: t("pelapor.categories.EVAKUASI_HEWAN"),
    short: t("pelapor.categoriesShort.EVAKUASI_HEWAN"),
  },
  {
    value: "PENYELAMATAN_LAINNYA",
    label: t("pelapor.categories.PENYELAMATAN_LAINNYA"),
    short: t("pelapor.categoriesShort.PENYELAMATAN_LAINNYA"),
  },
]);

const form = reactive({
  namaPelapor: "",
  nomorWhatsapp: "",
  kategoriKejadian: "KEBAKARAN_BANGUNAN" as KategoriKejadian,
  deskripsi: "",
  mediaUrlsRaw: "",
  setujuUuIte: false,
  waktuPersetujuan: "",
});

const { gpsStatus, isGpsValid, ambilLokasiGps, requireValidGpsBeforeSubmit } = usePelaporGps(true);

const {
  photos,
  processing: cameraProcessing,
  cameraError,
  addFilesFromCamera,
  removePhoto,
  clearPhotos,
} = usePelaporCamera();

const submitting = ref(false);
const validationError = ref("");

function normalizeWaNumber(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  const prefix = "62";
  if (digits.startsWith("0")) {
    return `${prefix}${digits.slice(1)}`;
  }
  return digits;
}

const trimmedNama = computed(() => form.namaPelapor.trim());
const isNamaValid = computed(() => trimmedNama.value.length >= 2);
const normalizedWa = computed<string>(() =>
  normalizeWaNumber(form.nomorWhatsapp),
);
const isWaValid = computed(() => /^628[0-9]{8,12}$/.test(normalizedWa.value));

const hasRequiredPhoto = computed(() => photos.value.length >= 1);

const canSubmit = computed(
  () =>
    !submitting.value &&
    isNamaValid.value &&
    isWaValid.value &&
    form.deskripsi.trim().length >= 10 &&
    isGpsValid.value &&
    hasRequiredPhoto.value &&
    form.setujuUuIte,
);

function generateUuidV4(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function handleToggleUuIte(): void {
  form.waktuPersetujuan = form.setujuUuIte ? new Date().toISOString() : "";
}

async function handleSubmit(): Promise<void> {
  validationError.value = "";
  const gpsOk = await requireValidGpsBeforeSubmit();
  if (!gpsOk) {
    validationError.value =
      gpsStatus.errorMessage ||
      t('pelapor.errGpsRequired');
    return;
  }

  if (!hasRequiredPhoto.value) {
    validationError.value =
      t('pelapor.errPhotoRequired');
    return;
  }

  if (
    !canSubmit.value ||
    gpsStatus.latitude === null ||
    gpsStatus.longitude === null ||
    gpsStatus.accuracyMeters === null
  ) {
    validationError.value =
      t('pelapor.errIncompleteForm');
    return;
  }

  submitting.value = true;
  try {
    const mediaUrls = photos.value.map((item) => item.previewUrl).slice(0, 3);

    const payload: LaporanPengaduanPayload = {
      client_report_id: generateUuidV4(),
      nama_pelapor: trimmedNama.value,
      nomor_whatsapp: normalizedWa.value,
      kategori_kejadian: form.kategoriKejadian,
      deskripsi: form.deskripsi.trim(),
      lokasi_gps: {
        latitude: gpsStatus.latitude,
        longitude: gpsStatus.longitude,
        accuracy_meters: gpsStatus.accuracyMeters,
        is_mock_location: gpsStatus.isMockLocation,
        captured_at: gpsStatus.capturedAt || new Date().toISOString(),
      },
      media_urls: mediaUrls,
      persetujuan_uu_ite: {
        disetujui: true,
        versi_teks: PERINGATAN_UU_ITE_V1.versi,
        waktu_persetujuan: form.waktuPersetujuan || new Date().toISOString(),
      },
      timestamp_klien: new Date().toISOString(),
    };
    emit("submit-laporan", payload);
    clearPhotos();
  } finally {
    submitting.value = false;
  }
}

</script>

<template>
  
  <div class="mb-3 flex items-center justify-end">
    <LanguageSwitcher />
  </div>
<form
    class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-md shadow-[#17124d]/5"
    @submit.prevent="handleSubmit">
    <div
      class="border-b border-slate-100 bg-gradient-to-b from-[#241d73]/[0.04] to-white px-4 py-4 sm:px-6">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <h2
            class="text-lg font-extrabold tracking-tight text-[#17124d] sm:text-xl">
            {{ t('pelapor.title') }}
          </h2>
          <p class="mt-0.5 text-xs text-slate-600">
            {{ t('pelapor.subtitle') }}
          </p>
        </div>
        <span
          class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-400/70 bg-red-700 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-50 shadow-sm">
          <span
            class="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-300"
          ></span>
          {{ t('pelapor.standby24h') }}
        </span>
      </div>
    </div>
    <div class="space-y-5 p-4 sm:p-6">
      <!-- 1. Identitas Pelapor -->
      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            for="nama-pelapor"
            class="block text-xs font-bold text-[#17124d]">
            {{ t('pelapor.reporterNameLabel') }} <span class="text-red-600">*</span>
          </label>
          <input
            id="nama-pelapor" aria-describedby="nama-pelapor-hint" :aria-invalid="form.namaPelapor.trim().length > 0 && form.namaPelapor.trim().length < 2"
            v-model="form.namaPelapor"
            type="text"
            required
            :placeholder="t('pelapor.reporterNamePh')"
            class="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#241d73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17124d] focus:ring-2 focus:ring-[#241d73]/20"
          />
          <p id="nama-pelapor-hint" class="mt-1 text-[11px] text-slate-500">{{ t('pelapor.reporterNameHint') }}
          </p>
        </div>

        <div>
          <label
            for="nomor-whatsapp"
            class="block text-xs font-bold text-[#17124d]">
            {{ t('pelapor.phoneLabel') }} <span class="text-red-600">*</span>
          </label>
          <input
            id="nomor-whatsapp"
            v-model="form.nomorWhatsapp"
            type="tel"
            required
            :placeholder="t('pelapor.phonePh')"
            class="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#241d73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17124d] focus:ring-2 focus:ring-[#241d73]/20"
          />
          <p class="mt-1 text-[11px] text-slate-500">
            {{ t('pelapor.autoNormalize') }}: <span class="font-mono text-slate-700">{{ normalizedWa || "-" }}</span>
          </p>
        </div>
      </div>

      <!-- 2. {{ t('pelapor.categoryLabel') }} -->
      <div>
        <span class="block text-xs font-bold text-[#17124d]">
          {{ t('pelapor.categoryLabel') }} <span class="text-red-600">*</span>
        </span>
        <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <button
            v-for="item in kategoriOptions"
            :key="item.value"
            type="button"
            class="rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition"
                :class="form.kategoriKejadian === item.value ? 'border-[#17124d] bg-[#17124d] text-white shadow-sm' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'"
            @click="form.kategoriKejadian = item.value">
            {{ item.label }}
          </button>
        </div>
      </div>

      <!-- 3. Lokasi & GPS -->
      <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="text-xs font-bold text-[#17124d]">
              {{ t('pelapor.gpsHeading') }} <span class="text-red-600">*</span>
            </h3>
            <p class="text-[11px] text-slate-600">
              {{ t('pelapor.gpsHint') }}
            </p>
          </div>
          <button
            type="button"
            :disabled="gpsStatus.loading"
            class="rounded-lg border border-[#17124d]/25 bg-white px-3 py-1.5 text-xs font-bold text-[#17124d] shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
            @click="ambilLokasiGps">
            {{ gpsStatus.loading ? t('pelapor.gpsSearching') : t('pelapor.gpsRefresh') }}
          </button>
        </div>

        <div class="mt-3 grid gap-2 text-xs sm:grid-cols-3">
          <div class="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <span class="text-[10px] font-semibold uppercase text-slate-400">{{ t('gps.coordinate') }}</span>
            <p class="mt-0.5 font-mono text-slate-800">
              {{
                gpsStatus.latitude !== null && gpsStatus.longitude !== null
                  ? `${gpsStatus.latitude.toFixed(6)}, ${gpsStatus.longitude.toFixed(6)}`
                  : t('gps.waiting')
              }}
            </p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <span class="text-[10px] font-semibold uppercase text-slate-400">{{ t('pelapor.accuracyLabel') }}</span>
            <p class="mt-0.5 font-mono text-slate-800">
              {{ gpsStatus.accuracyMeters !== null ? `${gpsStatus.accuracyMeters} m` : "-" }}
            </p>
          </div>
          <div class="rounded-lg border border-slate-200 bg-white px-3 py-2">
            <span class="text-[10px] font-semibold uppercase text-slate-400">Status</span>
            <p
              class="mt-0.5 font-semibold"
:class="isGpsValid ? 'text-emerald-700' : 'text-amber-700'">
              {{ isGpsValid ? t('pelapor.gpsValid') : t('pelapor.gpsInvalid') }}
            </p>
          </div>
        </div>

        <p
          v-if="gpsStatus.errorMessage" role="alert" aria-live="polite"
          class="mt-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
          {{ gpsStatus.errorMessage }}
        </p>
      </div>

      <!-- 4. Kronologi & Media -->
      <div class="space-y-4">
        <div>
          <label
            for="deskripsi-kejadian"
            class="block text-xs font-bold text-[#17124d]">
            {{ t('pelapor.descriptionLabel') }} <span class="text-red-600">*</span>
          </label>
          <textarea
            id="deskripsi-kejadian"
            v-model="form.deskripsi"
            rows="3"
            required
            :placeholder="t('pelapor.descriptionPh')"
            class="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#241d73] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17124d] focus:ring-2 focus:ring-[#241d73]/20"
          ></textarea>
          <p class="mt-1 text-[11px] text-slate-500">
            {{ t('pelapor.descMinCount').replace('{count}', String(form.deskripsi.trim().length)) }}
          </p>
        </div>

        <KameraBuktiDamkar
          :photos="photos"
          :processing="cameraProcessing"
          :error-message="cameraError"
          :gps-ready="isGpsValid"
          @capture="(files) => addFilesFromCamera(files, gpsStatus, requireValidGpsBeforeSubmit)"
          @remove="removePhoto"
        />
      </div>

      <!-- 5. Peringatan Hukum & Persetujuan Tunggal -->
      <div class="rounded-2xl border-2 border-amber-400/90 bg-amber-50/70 p-4">
        <div class="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-red-700">
          <span class="h-2.5 w-2.5 rounded-full bg-red-600"></span>
          <span>{{ t('legal.falseReportWarning') }}</span>
        </div>
        <p class="mt-2 text-xs leading-relaxed text-slate-700">
          {{ t('pelapor.uuIteDisclaimer') }}
        </p>

        <div class="mt-3 space-y-2.5">
          <details class="rounded-lg border border-amber-300/90 bg-white/90 px-3 py-2 text-left">
            <summary class="cursor-pointer select-none text-[11px] font-bold text-[#17124d]">
              {{ t('pelapor.legalBasisLink') }}
            </summary>
            <ul class="mt-2 list-disc space-y-1 pl-4 text-[11px] leading-relaxed text-slate-700">
              <li>
                <span class="font-semibold text-slate-900">
                  Pasal Utama untuk Panggilan atau Laporan Darurat Palsu
                </span>
              </li>
              <li>Pasal 265 huruf b UU 1/2023 (tanda bahaya palsu)</li>
              <li>Pasal 361 UU 1/2023</li>
              <li>Pasal 263 dan Pasal 264 UU 1/2023</li>
              <li>Pasal 28 ayat (3) UU ITE</li>
              <li>Pasal penghinaan atau fitnah (Pasal 433&ndash;438 UU 1/2023)</li>
            </ul>
          </details>

          <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-amber-300/80 bg-white/95 p-3 text-xs font-medium leading-relaxed text-slate-900">
            <input
              v-model="form.setujuUuIte"
              type="checkbox"
              required
              class="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-400 text-[#17124d] focus:ring-[#241d73]"
              @change="handleToggleUuIte"
            />
            <span>
              {{ t('pelapor.uuIteConsent') }}
            </span>
          </label>
        </div>
      </div>

      <p
        v-if="validationError"
        role="alert"
        aria-live="polite"
        class="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 sm:text-sm">
        {{ validationError }}
      </p>

      <button
        type="submit"
        :disabled="!canSubmit"
        class="w-full rounded-xl bg-gradient-to-r from-red-700 via-red-600 to-[#241d73] px-4 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-md shadow-red-900/20 transition hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:bg-none disabled:text-slate-500 disabled:shadow-none">
        {{
          submitting ? t('pelapor.submitting') : t('pelapor.submitEmergency')
        }}
      </button>
    </div>
  </form>
</template>
