// [Oultra29] Unit/smoke test event languagechange, 2 tombol IND/EN, & cleanup unmount
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

type Listener = (ev?: Event) => void;

function createMockWindow() {
  const storage = new Map<string, string>();
  const listeners = new Map<string, Set<Listener>>();
  const removedCalls: Array<{ type: string; fn: Listener }> = [];

  const localStorage = {
    getItem: (k: string) => (storage.has(k) ? storage.get(k)! : null),
    setItem: (k: string, v: string) => {
      storage.set(k, String(v));
    },
    removeItem: (k: string) => {
      storage.delete(k);
    },
    clear: () => storage.clear(),
  };

  return {
    localStorage,
    navigator: { language: "en-US", languages: ["en-US", "id-ID"] },
    addEventListener: (type: string, fn: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener: (type: string, fn: Listener) => {
      removedCalls.push({ type, fn });
      listeners.get(type)?.delete(fn);
    },
    dispatchEvent: (ev: { type: string }) => {
      const set = listeners.get(ev.type);
      if (!set) return;
      for (const fn of [...set]) fn(ev as Event);
    },
    __listeners: listeners,
    __removedCalls: removedCalls,
  };
}

test("LanguageSwitcher.vue mendaftarkan & membersihkan listener languagechange dengan benar", () => {
  const sourcePath = fileURLToPath(new URL("../LanguageSwitcher.vue", import.meta.url));
  const source = fs.readFileSync(sourcePath, "utf8");

  assert.match(source, /addEventListener\(\s*["']languagechange["']/, "Harus mendaftarkan listener languagechange");
  assert.match(source, /removeEventListener\(\s*["']languagechange["']/, "Harus melepas listener languagechange saat unmount");
  assert.match(source, /onUnmounted\s*\(/, "Cleanup harus berada di onUnmounted");
  assert.match(source, />\s*IND\s*<\/button>/, "Harus menampilkan tombol IND");
  assert.match(source, />\s*EN\s*<\/button>/, "Harus menampilkan tombol EN");
  assert.doesNotMatch(source, /damkar-lang-mode/, "Badge mode Auto/Manual tidak boleh tampil di UI");
});

test("Simulasi auto-follow vs manual override & cleanup saat unmount", () => {
  const win = createMockWindow();
  let resetCount = 0;

  const resetAutoLocale = () => {
    resetCount += 1;
    const manual = win.localStorage.getItem("damkar_karimun_locale_manual") === "1";
    if (!manual) {
      win.localStorage.setItem("damkar_karimun_locale", "en");
    }
  };

  const handleBrowserLanguageChange = () => {
    const manual = win.localStorage.getItem("damkar_karimun_locale_manual") === "1";
    if (!manual) {
      resetAutoLocale();
    }
  };

  win.addEventListener("languagechange", handleBrowserLanguageChange);

  // 1. Mode Auto -> languagechange memicu resetAutoLocale
  win.dispatchEvent({ type: "languagechange" });
  assert.equal(resetCount, 1);
  assert.equal(win.localStorage.getItem("damkar_karimun_locale"), "en");

  // 2. Mode Manual -> languagechange tidak menimpa
  win.localStorage.setItem("damkar_karimun_locale_manual", "1");
  win.localStorage.setItem("damkar_karimun_locale", "id");
  win.dispatchEvent({ type: "languagechange" });
  assert.equal(resetCount, 1);
  assert.equal(win.localStorage.getItem("damkar_karimun_locale"), "id");

  // 3. onUnmounted -> listener dilepas & event berikutnya diabaikan
  win.removeEventListener("languagechange", handleBrowserLanguageChange);
  win.localStorage.removeItem("damkar_karimun_locale_manual");
  win.dispatchEvent({ type: "languagechange" });
  assert.equal(resetCount, 1);
  assert.equal(win.__removedCalls.filter((c) => c.type === "languagechange").length, 1);
  assert.equal(win.__listeners.get("languagechange")?.size ?? 0, 0);
});