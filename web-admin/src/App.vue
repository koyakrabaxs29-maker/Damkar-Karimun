<!-- [Oultra29] Shell Aplikasi Damkar Kabupaten Karimun (Header Full-Width + Banner Sambutan Bersih) -->
<script setup lang="ts">
import AccessibilityWidget from "./components/AccessibilityWidget.vue";
import { AdminUtamaPage } from "./modules/admin";
import { useAppLocale } from "./i18n";
const { t } = useAppLocale();
// [Oultra29] Mode portal aktif (pelapor | admin) tanpa Vue Router
const activePortal = ref<"pelapor" | "admin">(
  typeof window !== "undefined" &&
    (new URLSearchParams(window.location.search).get("portal") === "admin" ||
      window.location.hash === "#admin")
    ? "admin"
    : "pelapor"
);
function setPortalMode(mode: "pelapor" | "admin"): void {
  activePortal.value = mode;
  try {
    const url = new URL(window.location.href);
    if (mode === "admin") url.searchParams.set("portal", "admin");
    else url.searchParams.delete("portal");
    window.history.replaceState({}, "", url.toString());
  } catch {}
}

// [Oultra29] Geser manual footer 4 arah (kiri, kanan, atas, bawah)
const FOOTER_OFFSET_KEY = "damkar_karimun_footer_offset";
const footerOffset = ref<{ x: number; y: number }>({ x: 0, y: 0 });
const isFooterDragging = ref(false);
let footerPointerId: number | null = null;
let footerStartX = 0;
let footerStartY = 0;
let footerOriginX = 0;
let footerOriginY = 0;

function clampFooterOffset(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(-240, Math.min(240, Math.round(x))),
    y: Math.max(-120, Math.min(120, Math.round(y))),
  };
}

function saveFooterOffset(next: { x: number; y: number }): void {
  const clamped = clampFooterOffset(next.x, next.y);
  footerOffset.value = clamped;
  try { window.localStorage.setItem(FOOTER_OFFSET_KEY, JSON.stringify(clamped)); } catch {}
}

function onFooterPointerDown(e: PointerEvent): void {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  (e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId);
  isFooterDragging.value = true;
  footerPointerId = e.pointerId;
  footerStartX = e.clientX;
  footerStartY = e.clientY;
  footerOriginX = footerOffset.value.x;
  footerOriginY = footerOffset.value.y;
}

function onFooterPointerMove(e: PointerEvent): void {
  if (!isFooterDragging.value || footerPointerId !== e.pointerId) return;
  footerOffset.value = clampFooterOffset(
    footerOriginX + (e.clientX - footerStartX),
    footerOriginY + (e.clientY - footerStartY)
  );
}

function onFooterPointerUp(e: PointerEvent): void {
  if (!isFooterDragging.value || footerPointerId !== e.pointerId) return;
  isFooterDragging.value = false;
  footerPointerId = null;
  saveFooterOffset(footerOffset.value);
}

function nudgeFooter(dx: number, dy: number): void {
  saveFooterOffset({ x: footerOffset.value.x + dx, y: footerOffset.value.y + dy });
}

function onFooterKeyDown(e: KeyboardEvent): void {
  const step = e.shiftKey ? 28 : 12;
  if (e.key === "ArrowLeft") { e.preventDefault(); nudgeFooter(-step, 0); }
  else if (e.key === "ArrowRight") { e.preventDefault(); nudgeFooter(step, 0); }
  else if (e.key === "ArrowUp") { e.preventDefault(); nudgeFooter(0, -step); }
  else if (e.key === "ArrowDown") { e.preventDefault(); nudgeFooter(0, step); }
}

const footerDragStyle = computed(() => ({
  transform: `translate3d(${footerOffset.value.x}px, ${footerOffset.value.y}px, 0)`,
}));
import { computed, onMounted, ref } from "vue";
import { usePelaporTracking } from "./modules/pelapor/composables/usePelaporTracking";
import PanelProsesDamkar from "./modules/pelapor/components/PanelProsesDamkar.vue";
import type { LaporanPengaduanPayload } from "./shared/types/laporan";
const logoPngUrl = '/LOGO-DAMKAR.png';
const logoPngBroken = ref(false);
import FormLaporanDamkar from './modules/pelapor/components/FormLaporanDamkar.vue';

interface ApiReportResponse {
  ok: boolean;
  idempotent_replay?: boolean;
  message?: string;
  data?: {
    id: string;
    client_report_id: string;
    nama_pelapor: string | null;
    status_laporan: string;
    is_mock_location: boolean;
    created_at: string;
  };
}

const logoUrl = '/logo-damkar.jpg';
const useFallbackEmblem = ref(false);
const lastPayload = ref<LaporanPengaduanPayload | null>(null);
const apiResponse = ref<ApiReportResponse | null>(null);
const apiError = ref('');
const sending = ref(false);

async function onSubmitLaporan(payload: LaporanPengaduanPayload): Promise<void> {
  lastPayload.value = payload;
  apiResponse.value = null;
  apiError.value = '';
  sending.value = true;

  try {
    const res = await fetch('/api/v1/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as ApiReportResponse;
    if (!res.ok || !data.ok) {
      apiError.value = data.message || `t('app.submitFailedHttp').replace('{status}', String(res.status))`;
      return;
    }
    apiResponse.value = data;
  } catch (err) {
    apiError.value = err instanceof Error ? err.message : 'Kesalahan jaringan ke server Damkar.';
  } finally {
    sending.value = false;
  }

    const apiData = apiResponse.value?.data;
  const kodeTiket = String(
    apiData?.client_report_id || apiData?.id || `DMK-${Date.now().toString().slice(-6)}`,
  ).toUpperCase();
  submitFeedback.value = `Laporan tercatat. Nomor tiket: ${kodeTiket}`;
  mulaiDariLaporan(
    kodeTiket,
    payload?.lokasi_gps?.latitude ?? null,
    payload?.lokasi_gps?.longitude ?? null,
  );
}

const submitFeedback = ref("");

const {
  tracking,
  loading: trackingLoading,
  errorMsg: trackingError,
  tahapIndex,
  mulaiDariLaporan,
  refreshTracking,
} = usePelaporTracking();

</script>

<template>
  <a href="#main-content" class="sr-only">Skip to main content</a>
  <div class="flex min-h-screen flex-col text-slate-900">
        <a
      href="#main-pelapor"
      class="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[#17124d] focus:px-4 focus:py-2.5 focus:text-xs focus:font-bold focus:text-white focus:outline-2 focus:outline-offset-2 focus:outline-amber-300">
      Lewati ke formulir laporan darurat
    </a>
<header
  v-if="activePortal === 'pelapor'"
      class="sticky top-0 z-30 w-full border-b-2 border-amber-400/80 bg-gradient-to-r from-[#17124d] via-[#241d73] to-[#991b1b] text-white shadow-lg shadow-[#17124d]/20"
    >
      <div class="mx-auto flex max-w-2xl items-center gap-3 px-4 py-3">
        <div
          class="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden shadow-inner"
        >
          <img
            v-if="!logoPngBroken"
            :src="logoPngUrl"
            :alt="t('brand.name') + ' - Yudha Brama Jaya'"
            class="h-full w-full object-contain p-0.5"
            @error="logoPngBroken = true"
          />
          <svg
            v-else
            viewBox="0 0 64 64"
            class="h-10 w-10"
            role="img"
            :aria-label="t('brand.name') + ' Yudha Brama Jaya'"
          >
            <path
              d="M32 4 L40 12 L52 10 L54 22 L60 32 L54 42 L52 54 L40 52 L32 60 L24 52 L12 54 L10 42 L4 32 L10 22 L12 10 L24 12 Z"
              fill="#241d73"
              stroke="#eab308"
              stroke-width="2.5"
            />
            <circle cx="32" cy="32" r="19" fill="#ffffff" stroke="#eab308" stroke-width="2.5" />
            <path
              d="M17 42 C16 28, 21 19, 27 15 C25 22, 26 27, 29 30 L29 45 L17 45 Z"
              fill="#dc2626"
            />
            <path
              d="M47 42 C48 28, 43 19, 37 15 C39 22, 38 27, 35 30 L35 45 L47 45 Z"
              fill="#dc2626"
            />
            <path
              d="M20 22 L30 33 M44 22 L34 33"
              stroke="#eab308"
              stroke-width="4"
              stroke-linecap="round"
            />
            <rect x="29" y="13" width="6" height="34" rx="1.5" fill="#facc15" stroke="#17124d" stroke-width="1.2" />
            <circle cx="32" cy="34" r="6.5" fill="#facc15" stroke="#17124d" stroke-width="1.8" />
          </svg>
        </div>
        <div class="min-w-0">
          <h1 class="truncate text-xl font-extrabold tracking-tight text-white sm:text-base">{{ t('brand.name') }}</h1>
          <p class="truncate text-[11px] font-bold uppercase tracking-[0.14em] text-amber-300">
            Yudha Brama Jaya
          </p>
        </div>
      </div>
    </header>

      <div v-if="activePortal === 'pelapor'" class="mx-auto flex max-w-2xl items-center justify-end gap-2 px-4 pt-3">
        <button type="button" class="rounded-lg border px-2.5 py-1 text-xs font-bold" :class="activePortal === 'pelapor' ? 'border-[#17124d] bg-[#17124d] text-white' : 'border-slate-300 bg-white text-slate-700'" @click="setPortalMode('pelapor')">Pelapor</button>
        <button type="button" class="rounded-lg border px-2.5 py-1 text-xs font-bold border-slate-300 bg-white text-slate-700" @click="setPortalMode('admin')">Admin Utama</button>
      </div>
      <AdminUtamaPage
  v-if="activePortal === 'admin'"
  :brand-name="t('brand.name')"
  :platform-label="t('app.platformDigital')"
  :locale-label="'ID/EN'"
  @switch-portal="setPortalMode"
  @toggle-locale="() => {}"
/>
      <template v-else>
      <main id="main-content" tabindex="-1" class="flex-1 px-3 py-4 sm:px-4 sm:py-6 focus:outline-none">
      <div class="mx-auto max-w-2xl space-y-4">
        <section
          :aria-label="t('app.platformDigital') + ' ' + t('brand.name')"
          class="relative overflow-hidden rounded-2xl border border-amber-400/60 bg-gradient-to-br from-[#17124d] via-[#241d73] to-[#991b1b] px-5 py-5 text-white shadow-md shadow-[#17124d]/15"
        >
          <div class="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-amber-400/15 blur-2xl"></div>
          <div class="relative flex flex-col gap-1.5">
            <p class="text-xs font-semibold tracking-wide text-amber-200 sm:text-sm">
              {{ t('app.welcomePrefix') }}
            </p>
            <p class="text-xs font-bold uppercase tracking-[0.18em] text-indigo-100 sm:text-sm">
              {{ t('app.inPlatformPrefix') }} {{ t('app.platformDigital') }}
            </p>
            <h2 class="text-xl font-black tracking-wide text-amber-300 drop-shadow-sm sm:text-2xl">{{ t('brand.name') }}</h2>
          </div>
        </section>

        <FormLaporanDamkar @submit-laporan="onSubmitLaporan" />
        <PanelProsesDamkar
          :tracking="tracking"
          :tahap-index="tahapIndex"
          :loading="trackingLoading"
          :error-msg="trackingError"
          @refresh="refreshTracking()"
        />

        <section
          v-if="sending"
          class="flex items-center gap-3 rounded-2xl border border-[#241d73]/20 bg-white p-4 text-sm font-medium text-[#241d73] shadow-sm"
        >
          <span class="h-4 w-4 animate-spin rounded-full border-2 border-[#241d73] border-t-amber-400"></span>
          <span>t('app.submittingToCommand')</span>
        </section>

        <section
          v-if="apiError"
          class="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-900 shadow-sm"
        >
          {{ apiError }}
        </section>

        <section
          v-if="apiResponse"
          class="rounded-2xl border border-emerald-400/60 bg-emerald-50/90 p-4 text-xs text-emerald-950 shadow-sm"
        >
          <div class="mb-2 flex items-center justify-between gap-2">
            <span class="font-bold text-emerald-900">
              Laporan Tercatat {{ apiResponse.idempotent_replay ? '(Replay Idempoten · 200)' : '(Baru · 201)' }}
            </span>
            <span class="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-semibold text-white">
              {{ apiResponse.data?.status_laporan }}
            </span>
          </div>
          <pre class="overflow-x-auto rounded-lg bg-slate-900 p-3 text-emerald-300">{{ JSON.stringify(apiResponse.data, null, 2) }}</pre>
        </section>

        <details
          v-if="lastPayload"
          class="rounded-2xl border border-slate-200 bg-slate-900 p-4 text-xs text-amber-200 shadow-sm"
        >
          <summary class="cursor-pointer font-semibold text-white">
            Lihat JSON Payload Terakhir
          </summary>
          <pre class="mt-2 overflow-x-auto text-emerald-300">{{ JSON.stringify(lastPayload, null, 2) }}</pre>
        </details>
      </div>
    </main>
      </template>

    <footer v-if="activePortal === 'pelapor'" class="border-t border-amber-400/80 bg-gradient-to-r from-[#17124d] via-[#5c1244] to-[#8f1626] text-slate-100">
  <div class="damkar-footer-align">
<div class="damkar-footer-shift" :style="footerDragStyle">
<div class="w-full py-6 w-full py-6">
        <div class="grid gap-6 sm:grid-cols-2 sm:items-start">
          <div class="space-y-4">
            <div class="space-y-1">
              <h2 class="text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                {{ t('app.officeAddressLabel') }}
              </h2>
              <p class="text-xs leading-relaxed text-slate-100">
                {{ t('app.officeAddressValue') }}
              </p>
              <p class="text-[11px] font-medium text-amber-100/90">
                {{ t('app.districtLabel') }}
              </p>
            </div>

            <div class="space-y-1.5">
              <h2 class="text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
                {{ t('app.emergencyContactLabel') }}
              </h2>
              <div class="flex flex-col items-start gap-1.5">
                <a
                  href="tel:07777364263"
                  :aria-label="t('footer.emergencyTitle')"
                  class="inline-flex items-center gap-1.5 text-xs font-medium text-white transition hover:text-amber-300"
                >
                  <svg class="h-3.5 w-3.5 shrink-0 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  <span>0777 - 7364263</span>
                </a>

                <a
                  href="https://wa.me/628136896184"
                  target="_blank"
                  rel="noopener noreferrer"
                  :aria-label="t('footer.emergencyTitle')"
                  class="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300 transition hover:text-emerald-200"
                >
                  <svg class="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M20.52 3.48A11.82 11.82 0 0 0 12.07 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.96L0 24l6.31-1.66a11.86 11.86 0 0 0 5.76 1.47h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.46-8.43zm-8.45 18.32h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.75.98 1-3.65-.24-.38a9.85 9.85 0 0 1-1.51-5.24c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 0 1 2.9 6.99c0 5.45-4.44 9.89-9.9 9.89zm5.43-7.41c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.14-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.06 2.88 1.21 3.08.15.2 2.09 3.19 5.06 4.47.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
                  </svg>
                  <span>0813-6896-184</span>
                </a>
              </div>
            </div>
          </div>

          <div class="space-y-1.5 sm:justify-self-end sm:text-right">
            <h2 class="text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
              Media Sosial
            </h2>
            <div class="flex flex-col gap-1.5 sm:items-end">
              <a
                href="https://instagram.com/bpbddamkarkarimun"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="t('footer.socialTitle') + ' Instagram'"
                class="inline-flex items-center gap-1.5 text-xs font-medium text-white transition hover:text-amber-300"
              >
                <svg class="h-3.5 w-3.5 shrink-0 text-pink-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
                <span>@bpbddamkarkarimun</span>
              </a>

              <span
                :aria-label="t('footer.socialTitle') + ' Facebook'"
                aria-disabled="true"
                title="Tautan Facebook belum tersedia"
                class="inline-flex cursor-not-allowed items-center justify-center rounded-md border border-white/15 bg-white/5 p-1 text-white/60"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
                </svg>
              </span>

              <span
                :aria-label="t('footer.socialTitle') + ' TikTok'"
                aria-disabled="true"
                title="Tautan TikTok belum tersedia"
                class="inline-flex cursor-not-allowed items-center justify-center rounded-md border border-white/15 bg-white/5 p-1 text-white/60"
              >
                <svg class="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
                </svg>
              </span>
            </div>
          </div>
        </div>

        <div class="mt-5 border-t border-white/15 pt-3 text-center text-[11px] text-slate-200/85">
          &copy; 2026 DAMKAR KARIMUN
        </div>
      </div>
    </div>
  </div>
</footer>
  </div>
  <AccessibilityWidget v-if="activePortal === 'pelapor'" />
</template>

<style scoped>
/* [Oultra29] Sejajarkan batas footer persis dengan header & form (max-w-2xl = 672px) */
/* [Oultra29] Sejajarkan batas footer persis dengan header & form (max-w-2xl = 672px) */
.damkar-footer-align {
  width: 100%;
  max-width: 672px;
  margin: 0 auto;
  padding: 0;
  box-sizing: border-box;
}
.damkar-footer-shift {
  width: 100%;
  box-sizing: border-box;
  will-change: transform;
}
.damkar-footer-shift {
  width: 100%;
  box-sizing: border-box;
  will-change: transform;
}
</style>
