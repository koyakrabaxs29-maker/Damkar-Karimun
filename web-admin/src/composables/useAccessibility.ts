// [Oultra29] Composable aksesibilitas web (kontras, skala huruf, spasi, motion, TTS)
import { computed, ref, watch } from "vue";

export type A11yContrast = "normal" | "high";
export type A11ySpacing = "normal" | "wide";

export interface A11yState {
  fontScale: number;        // 100 | 115 | 130
  contrast: A11yContrast;
  spacing: A11ySpacing;
  highlightLinks: boolean;
  reducedMotion: boolean;
}

const STORAGE_KEY = "damkar_karimun_a11y";

const DEFAULT_STATE: A11yState = {
  fontScale: 100,
  contrast: "normal",
  spacing: "normal",
  highlightLinks: false,
  reducedMotion:
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
};

function loadInitialState(): A11yState {
  if (typeof window === "undefined") return { ...DEFAULT_STATE };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE };
    const parsed = JSON.parse(raw) as Partial<A11yState>;
    return {
      fontScale: [100, 115, 130].includes(Number(parsed.fontScale)) ? Number(parsed.fontScale) : 100,
      contrast: parsed.contrast === "high" ? "high" : "normal",
      spacing: parsed.spacing === "wide" ? "wide" : "normal",
      highlightLinks: Boolean(parsed.highlightLinks),
      reducedMotion:
        typeof parsed.reducedMotion === "boolean"
          ? parsed.reducedMotion
          : DEFAULT_STATE.reducedMotion,
    };
  } catch {
    return { ...DEFAULT_STATE };
  }
}

const state = ref<A11yState>(loadInitialState());
const isSpeaking = ref(false);
let initialized = false;

function applyToDocument(current: A11yState): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.style.fontSize = `${current.fontScale}%`;
  root.setAttribute("data-a11y-contrast", current.contrast);
  root.setAttribute("data-a11y-spacing", current.spacing);
  root.setAttribute("data-a11y-links", current.highlightLinks ? "highlight" : "normal");
  root.setAttribute("data-a11y-motion", current.reducedMotion ? "reduced" : "normal");
}

function persistState(current: A11yState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

export function useAccessibility() {
  if (!initialized) {
    initialized = true;
    applyToDocument(state.value);
    watch(
      state,
      (next) => {
        applyToDocument(next);
        persistState(next);
      },
      { deep: true }
    );
  }

  const canSpeak = computed(
    () => typeof window !== "undefined" && "speechSynthesis" in window
  );

  function setFontScale(scale: number): void {
    state.value.fontScale = [100, 115, 130].includes(scale) ? scale : 100;
  }

  function toggleContrast(): void {
    state.value.contrast = state.value.contrast === "high" ? "normal" : "high";
  }

  function toggleSpacing(): void {
    state.value.spacing = state.value.spacing === "wide" ? "normal" : "wide";
  }

  function toggleHighlightLinks(): void {
    state.value.highlightLinks = !state.value.highlightLinks;
  }

  function toggleReducedMotion(): void {
    state.value.reducedMotion = !state.value.reducedMotion;
  }

  function resetAccessibility(): void {
    stopSpeech();
    state.value = {
      fontScale: 100,
      contrast: "normal",
      spacing: "normal",
      highlightLinks: false,
      reducedMotion: false,
    };
  }

  function stopSpeech(): void {
    if (!canSpeak.value) return;
    window.speechSynthesis.cancel();
    isSpeaking.value = false;
  }

  function speakText(lang = "id-ID"): void {
    if (!canSpeak.value) return;
    if (isSpeaking.value) {
      stopSpeech();
      return;
    }

    const selection = window.getSelection?.()?.toString().trim();
    const mainEl = document.querySelector("main") ?? document.body;
    const text = (selection || mainEl?.innerText || "").trim().slice(0, 2500);
    if (!text) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.onend = () => {
      isSpeaking.value = false;
    };
    utterance.onerror = () => {
      isSpeaking.value = false;
    };
    isSpeaking.value = true;
    window.speechSynthesis.speak(utterance);
  }

  return {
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
    stopSpeech,
  };
}