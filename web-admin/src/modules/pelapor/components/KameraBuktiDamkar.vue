<!-- [Oultra29] Komponen Kamera Bukti Pelapor (maks. 3 foto + stempel GPS & waktu) -->
<script setup lang="ts">
import { useAppLocale } from "../../../i18n";
const { t } = useAppLocale();
import { ref } from "vue";
import { MAX_BUKTI_FOTO, type FotoBuktiItem } from "../composables/usePelaporCamera";

defineProps<{
  photos: FotoBuktiItem[];
  processing: boolean;
  errorMessage: string;
  gpsReady: boolean;
}>();

const emit = defineEmits<{
  (e: "capture", files: FileList | null): void;
  (e: "remove", id: string): void;
}>();

const fileInputRef = ref<HTMLInputElement | null>(null);

function openCamera(): void {
  fileInputRef.value?.click();
}

function onFileChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  emit("capture", input.files);
  input.value = "";
}
</script>

<template>
  <div class="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:p-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-xs font-bold text-[#17124d]">
          {{ t('camera.title') }} <span class="text-red-600">*</span> ({{ t('camera.requirement').replace('{min}', '1').replace('{max}', String(MAX_BUKTI_FOTO)) }})
        </h3>
        <p class="text-[11px] text-slate-600">
          {{ t('camera.hint') }}
        </p>
      </div>

      <button
        type="button"
        :disabled="processing || photos.length >= MAX_BUKTI_FOTO" aria-live="polite"
        class="inline-flex items-center gap-1.5 rounded-lg bg-[#17124d] px-3 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#241d73] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500"
        @click="openCamera"
      >
        <span>{{ processing ? t('camera.processing') : t('camera.openCamera') }}</span>
      </button>

      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        class="hidden"
        @change="onFileChange"
      />
    </div>

    <p
      v-if="!gpsReady" role="status" aria-live="polite"
      class="mt-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900"
    >
      {{ t('camera.gpsNotLocked') }}
    </p>

    <p
      v-if="errorMessage"
      class="mt-2.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700"
    >
      {{ errorMessage }}
    </p>

    <div
      v-if="photos.length > 0"
      class="mt-3 grid gap-3 sm:grid-cols-3"
    >
      <div
        v-for="item in photos"
        :key="item.id"
        class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <img
          :src="item.previewUrl"
          :alt="item.fileName"
          class="h-36 w-full object-cover"
        />
        <div class="space-y-1 p-2.5 text-[11px]">
          <div class="flex items-center justify-between gap-2">
            <span class="truncate font-bold text-slate-800">{{ item.fileName }}</span>
            <button
              type="button"
              class="shrink-0 font-semibold text-red-600 hover:underline"
              @click="emit('remove', item.id)"
            >
              Hapus
            </button>
          </div>
          <p class="font-mono text-[10px] text-slate-600">
            {{
              item.latitude !== null && item.longitude !== null
                ? `${item.latitude.toFixed(5)}, ${item.longitude.toFixed(5)}`
                : t('camera.noGps')
            }}
          </p>
          <p class="text-[10px] text-slate-500">
            {{ new Date(item.capturedAt).toLocaleString("id-ID") }}
          </p>
        </div>
      </div>
    </div>
  </div>
</template>