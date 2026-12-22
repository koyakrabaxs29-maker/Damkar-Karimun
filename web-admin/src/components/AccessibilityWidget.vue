<script setup lang="ts">
// [Oultra29] Panel aksesibilitas WCAG (kontras, ukuran huruf, spasi, tautan, motion, TTS)
import { nextTick, onBeforeUnmount, ref } from "vue";
import { useAccessibility } from "../composables/useAccessibility";
import { useAppLocale } from "../i18n";

const isOpen = ref(false);
const toggleBtnRef = ref<HTMLButtonElement | null>(null);
const panelRef = ref<HTMLDivElement | null>(null);

const { locale, t } = useAppLocale();
const {
  state,
  isSpeaking,
  canSpeak,
  setFontScale,
  toggleContrast,
  toggleSpacing,
  toggleHighlightLinks,
  toggleReducedMotion,
  resetAccessibility,
  speakText,
} = useAccessibility();

function onKeyDown(e: KeyboardEvent): void {
  if (e.key === "Escape" && isOpen.value) {
    closePanel(true);
  }
}

async function openPanel(): Promise<void> {
  isOpen.value = true;
  window.addEventListener("keydown", onKeyDown);
  await nextTick();
  panelRef.value?.querySelector<HTMLButtonElement>("button")?.focus();
}

function closePanel(restoreFocus = false): void {
  isOpen.value = false;
  window.removeEventListener("keydown", onKeyDown);
  if (restoreFocus) {
    toggleBtnRef.value?.focus();
  }
}

function togglePanel(): void {
  if (isOpen.value) closePanel(false);
  else void openPanel();
}

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeyDown);
});
</script>

<template>
  <div class="damkar-a11y-root">
    <button
      ref="toggleBtnRef"
      type="button"
      class="damkar-a11y-fab"
      aria-controls="damkar-a11y-panel"
      :aria-expanded="isOpen"
      :aria-label="t('a11y.toggleLabel') || 'Menu Aksesibilitas'"
      @click="togglePanel"
    >
      <span aria-hidden="true">a11y</span>
    </button>

    <div
      v-if="isOpen"
      id="damkar-a11y-panel"
      ref="panelRef"
      class="damkar-a11y-panel"
      role="dialog"
      aria-modal="false"
      :aria-label="t('a11y.title') || 'Aksesibilitas Web'"
    >
      <div class="damkar-a11y-header">
        <strong>{{ t("a11y.title") || "Aksesibilitas Web" }}</strong>
        <button type="button" @click="closePanel(true)">
          {{ t("a11y.close") || "Tutup" }}
        </button>
      </div>

      <div class="damkar-a11y-group">
        <span>{{ t("a11y.fontSize") || "Ukuran Huruf" }}</span>
        <div class="damkar-a11y-row">
          <button
            v-for="scale in [100, 115, 130]"
            :key="scale"
            type="button"
            :aria-pressed="state.fontScale === scale"
            @click="setFontScale(scale)"
          >
            {{ scale }}%
          </button>
        </div>
      </div>

      <div class="damkar-a11y-actions">
        <button
          type="button"
          :aria-pressed="state.contrast === 'high'"
          @click="toggleContrast"
        >
          {{ t("a11y.highContrast") || "Kontras Tinggi" }}
        </button>

        <button
          type="button"
          :aria-pressed="state.spacing === 'wide'"
          @click="toggleSpacing"
        >
          {{ t("a11y.wideSpacing") || "Spasi Teks Lebar" }}
        </button>

        <button
          type="button"
          :aria-pressed="state.highlightLinks"
          @click="toggleHighlightLinks"
        >
          {{ t("a11y.highlightLinks") || "Sorot Tautan" }}
        </button>

        <button
          type="button"
          :aria-pressed="state.reducedMotion"
          @click="toggleReducedMotion"
        >
          {{ t("a11y.reducedMotion") || "Kurangi Animasi" }}
        </button>

        <button
          v-if="canSpeak"
          type="button"
          :aria-pressed="isSpeaking"
          @click="speakText(locale === 'en' ? 'en-US' : 'id-ID')"
        >
          {{
            isSpeaking
              ? (t("a11y.stopRead") || "Hentikan Baca")
              : (t("a11y.readPage") || "Baca Halaman (TTS)")
          }}
        </button>
      </div>

      <button type="button" class="damkar-a11y-reset" @click="resetAccessibility">
        {{ t("a11y.reset") || "Reset Pengaturan" }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.damkar-a11y-root {
  position: fixed;
  right: 18px;
  bottom: 18px;
  z-index: 60;
}

.damkar-a11y-fab {
  width: 52px;
  height: 52px;
  border-radius: 9999px;
  border: 2px solid #ffffff;
  background: #0f172a;
  color: #ffffff;
  font-weight: 700;
  cursor: pointer;
  box-shadow: 0 8px 20px rgba(15, 23, 42, 0.28);
}

.damkar-a11y-panel {
  position: absolute;
  right: 0;
  bottom: 64px;
  width: 280px;
  padding: 14px;
  border-radius: 14px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.22);
  display: grid;
  gap: 10px;
}

.damkar-a11y-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.damkar-a11y-group {
  display: grid;
  gap: 6px;
  font-size: 13px;
}

.damkar-a11y-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.damkar-a11y-actions {
  display: grid;
  gap: 6px;
}

.damkar-a11y-panel button {
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #0f172a;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  text-align: left;
}

.damkar-a11y-row button {
  text-align: center;
}

.damkar-a11y-panel button[aria-pressed="true"] {
  background: #991b1b;
  border-color: #7f1d1d;
  color: #ffffff;
}

.damkar-a11y-reset {
  background: #e2e8f0 !important;
  text-align: center !important;
}
</style>