<script setup lang="ts">
// [Oultra29] LanguageSwitcher 2 pilihan (IND & EN) dengan auto-follow browser & cleanup unmount
import { onMounted, onUnmounted } from "vue";
import { resetAutoLocale, setAppLocale, useAppLocale, type AppLocale } from "../i18n";

const MANUAL_KEY = "damkar_karimun_locale_manual";
const { locale, t } = useAppLocale();

function selectLocale(next: AppLocale): void {
  setAppLocale(next, true);
}

function handleBrowserLanguageChange(): void {
  if (typeof window === "undefined") return;
  const manual = window.localStorage.getItem(MANUAL_KEY) === "1";
  if (!manual) {
    resetAutoLocale();
  }
}

onMounted(() => {
  if (typeof window === "undefined") return;
  window.addEventListener("languagechange", handleBrowserLanguageChange);
});

onUnmounted(() => {
  if (typeof window === "undefined") return;
  window.removeEventListener("languagechange", handleBrowserLanguageChange);
});
</script>

<template>
  <div class="damkar-lang-switcher" role="group" :aria-label="t('app.languageSwitcherLabel') || 'Language switcher'">
    <button
      type="button"
      :aria-pressed="locale === 'id'"
      @click="selectLocale('id')"
    >
      IND
    </button>
    <button
      type="button"
      :aria-pressed="locale === 'en'"
      @click="selectLocale('en')"
    >
      EN
    </button>
  </div>
</template>

<style scoped>
/* [Oultra29] Styling ringkas 2 tombol IND / EN */
.damkar-lang-switcher {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 9999px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
  font-size: 12px;
  line-height: 1;
}

.damkar-lang-switcher button {
  appearance: none;
  border: 1px solid transparent;
  border-radius: 9999px;
  padding: 5px 11px;
  background: #f1f5f9;
  color: #0f172a;
  font-weight: 700;
  cursor: pointer;
  transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.damkar-lang-switcher button:hover {
  background: #e2e8f0;
}

.damkar-lang-switcher button[aria-pressed="true"] {
  background: #991b1b;
  color: #ffffff;
  border-color: #7f1d1d;
}

.damkar-lang-switcher button:focus-visible {
  outline: 2px solid #1d4ed8;
  outline-offset: 2px;
}
</style>