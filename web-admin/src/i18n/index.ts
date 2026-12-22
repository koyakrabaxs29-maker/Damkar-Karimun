// [Oultra29] Runtime i18n offline-safe dengan auto-detect browser & sinkronisasi dokumen
import { computed, ref, watch } from "vue";
import idLocale from "../locales/id.json";
import enLocale from "../locales/en.json";

export type AppLocale = "id" | "en";

const STORAGE_KEY = "damkar_karimun_locale";
const MANUAL_KEY = "damkar_karimun_locale_manual";

const MESSAGES: Record<AppLocale, Record<string, unknown>> = {
  id: idLocale as Record<string, unknown>,
  en: enLocale as Record<string, unknown>,
};

function detectBrowserLocale(): AppLocale {
  if (typeof navigator === "undefined") return "id";
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter(Boolean);

  for (const tag of candidates) {
    const normalized = String(tag).toLowerCase();
    if (normalized.startsWith("en")) return "en";
    if (normalized.startsWith("id") || normalized.startsWith("ms")) return "id";
  }
  return "id";
}

function resolveInitialLocale(): AppLocale {
  if (typeof window === "undefined") return "id";
  const isManual = window.localStorage.getItem(MANUAL_KEY) === "1";
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (isManual && (saved === "id" || saved === "en")) {
    return saved;
  }
  const detected = detectBrowserLocale();
  window.localStorage.setItem(STORAGE_KEY, detected);
  return detected;
}

const currentLocale = ref<AppLocale>(resolveInitialLocale());

function getByPath(obj: Record<string, unknown>, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in acc) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

export function translateKey(key: string, locale: AppLocale = currentLocale.value): string {
  const primary = getByPath(MESSAGES[locale], key);
  if (typeof primary === "string") return primary;
  const fallback = getByPath(MESSAGES.id, key);
  if (typeof fallback === "string") return fallback;
  return key;
}

function syncDocumentLocale(locale: AppLocale): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("lang", locale === "en" ? "en" : "id");
  const title = translateKey("app.documentTitle", locale);
  if (title !== "app.documentTitle") {
    document.title = title;
  }
}

syncDocumentLocale(currentLocale.value);

watch(
  currentLocale,
  (next) => {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, next);
    }
    syncDocumentLocale(next);
  },
  { immediate: false }
);

export function setAppLocale(locale: AppLocale, manual = true): void {
  currentLocale.value = locale;
  if (typeof window !== "undefined" && manual) {
    window.localStorage.setItem(MANUAL_KEY, "1");
  }
}

export function resetAutoLocale(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(MANUAL_KEY);
  }
  setAppLocale(detectBrowserLocale(), false);
}

export function useAppLocale() {
  const locale = computed(() => currentLocale.value);
  const t = (key: string) => translateKey(key, currentLocale.value);
  return {
    locale,
    t,
    setLocale: (next: AppLocale) => setAppLocale(next, true),
    resetAutoLocale,
  };
}