// [Oultra29] Runtime locale reaktif berbasis JSON lokal (offline-safe, tanpa npm registry)
import { ref } from 'vue';
import id from '../locales/id.json';
import en from '../locales/en.json';

const STORAGE_KEY = 'damkar_karimun_locale';
export const SUPPORTED_LOCALES = ['id', 'en'] as const;
export type AppLocale = (typeof SUPPORTED_LOCALES)[number];

type MessagesMap = Record<string, unknown>;
const MESSAGES: Record<AppLocale, MessagesMap> = {
  id: id as MessagesMap,
  en: en as MessagesMap,
};

function detectInitialLocale(): AppLocale {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && (SUPPORTED_LOCALES as readonly string[]).includes(saved)) {
      return saved as AppLocale;
    }
  } catch {
    // Abaikan jika storage diblokir
  }
  const navLang = (navigator.language || 'id').toLowerCase().split('-')[0];
  return (SUPPORTED_LOCALES as readonly string[]).includes(navLang)
    ? (navLang as AppLocale)
    : 'id';
}

const currentLocale = ref<AppLocale>(detectInitialLocale());
if (typeof document !== 'undefined') {
  document.documentElement.lang = currentLocale.value;
}

function resolveKey(obj: MessagesMap, key: string): string | undefined {
  const parts = key.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === 'string' ? cur : undefined;
}

export function setAppLocale(locale: AppLocale): void {
  currentLocale.value = locale;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Abaikan jika storage diblokir
  }
}

export function translateKey(key: string, params?: Record<string, string | number>): string {
  const activeDict = MESSAGES[currentLocale.value] ?? MESSAGES.id;
  const fallbackDict = MESSAGES.id;
  let text = resolveKey(activeDict, key) ?? resolveKey(fallbackDict, key) ?? key;

  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll(`{${k}}`, String(v));
    }
  }
  return text;
}

export function useAppLocale() {
  return {
    locale: currentLocale,
    setLocale: setAppLocale,
    t: translateKey,
  };
}