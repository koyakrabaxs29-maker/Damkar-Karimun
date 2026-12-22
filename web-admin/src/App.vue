<script setup lang="ts">
// [Oultra29] App.vue — Footer sejajar form + geser manual 4 arah (kiri/kanan/atas/bawah) + A11yWidget
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import AccessibilityWidget from "./components/AccessibilityWidget.vue";
import LanguageSwitcher from "./components/LanguageSwitcher.vue";
import { useAppLocale } from "./i18n";

interface FooterOffset {
  x: number;
  y: number;
}

const FOOTER_OFFSET_KEY = "damkar_karimun_footer_offset";
const { t } = useAppLocale();

const footerSectionRef = ref<HTMLElement | null>(null);
const footerOffset = ref<FooterOffset>(loadFooterOffset());
const isDragging = ref(false);

let dragPointerId: number | null = null;
let dragStartX = 0;
let dragStartY = 0;
let originX = 0;
let originY = 0;

function loadFooterOffset(): FooterOffset {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  try {
    const raw = window.localStorage.getItem(FOOTER_OFFSET_KEY);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw) as Partial<FooterOffset>;
    const x = Number.isFinite(Number(parsed.x)) ? Number(parsed.x) : 0;
    const y = Number.isFinite(Number(parsed.y)) ? Number(parsed.y) : 0;
    return { x, y };
  } catch {
    return { x: 0, y: 0 };
  }
}

function clampOffset(nextX: number, nextY: number): FooterOffset {
  const el = footerSectionRef.value;
  const maxX = el ? Math.max(120, Math.round(el.clientWidth * 0.35)) : 260;
  const maxY = 180;
  return {
    x: Math.max(-maxX, Math.min(maxX, Math.round(nextX))),
    y: Math.max(-maxY, Math.min(maxY, Math.round(nextY))),
  };
}

function commitOffset(nextX: number, nextY: number): void {
  const clamped = clampOffset(nextX, nextY);
  footerOffset.value = clamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(FOOTER_OFFSET_KEY, JSON.stringify(clamped));
    } catch {
      // Abaikan jika storage diblokir
    }
  }
}

function nudgeFooter(dx: number, dy: number): void {
  commitOffset(footerOffset.value.x + dx, footerOffset.value.y + dy);
}

function resetFooterOffset(): void {
  commitOffset(0, 0);
}

function onHandlePointerDown(e: PointerEvent): void {
  if (e.button !== 0 && e.pointerType === "mouse") return;
  const target = e.currentTarget as HTMLElement | null;
  target?.setPointerCapture?.(e.pointerId);

  isDragging.value = true;
  dragPointerId = e.pointerId;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  originX = footerOffset.value.x;
  originY = footerOffset.value.y;
}

function onHandlePointerMove(e: PointerEvent): void {
  if (!isDragging.value || dragPointerId !== e.pointerId) return;
  const dx = e.clientX - dragStartX;
  const dy = e.clientY - dragStartY;
  footerOffset.value = clampOffset(originX + dx, originY + dy);
}

function finishDrag(e?: PointerEvent): void {
  if (!isDragging.value) return;
  if (e && dragPointerId !== null && e.pointerId !== dragPointerId) return;
  isDragging.value = false;
  dragPointerId = null;
  commitOffset(footerOffset.value.x, footerOffset.value.y);
}

function onHandleKeyDown(e: KeyboardEvent): void {
  const step = e.shiftKey ? 32 : 12;
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    nudgeFooter(-step, 0);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    nudgeFooter(step, 0);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    nudgeFooter(0, -step);
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    nudgeFooter(0, step);
  }
}

const footerInnerStyle = computed(() => ({
  transform: `translate3d(${footerOffset.value.x}px, ${footerOffset.value.y}px, 0)`,
}));

onMounted(() => {
  const clamped = clampOffset(footerOffset.value.x, footerOffset.value.y);
  if (clamped.x !== footerOffset.value.x || clamped.y !== footerOffset.value.y) {
    footerOffset.value = clamped;
  }
});

onBeforeUnmount(() => {
  isDragging.value = false;
  dragPointerId = null;
});
</script>

<template>
  <div class="damkar-shell">
    <a href="#main-content" class="sr-only">Skip to main content</a>

    <header class="damkar-topbar">
      <div class="damkar-topbar-inner">
        <div class="damkar-brand">
          <span class="damkar-brand-title">DAMKAR Karimun</span>
          <span class="damkar-brand-sub">YUDHA BRAMA JAYA</span>
        </div>
        <LanguageSwitcher />
      </div>
    </header>

    <main id="main-content" class="damkar-main">
      <router-view />
    </main>

    <footer ref="footerSectionRef" class="damkar-footer">
      <div class="damkar-footer-container">
        <div class="damkar-footer-controls" role="toolbar" aria-label="Kontrol posisi footer">
          <button
            type="button"
            class="damkar-drag-handle"
            :class="{ 'is-dragging': isDragging }"
            title="Tarik untuk menggeser kiri/kanan/atas/bawah, atau gunakan tombol panah"
            aria-label="Geser footer manual (kiri, kanan, atas, bawah)"
            @pointerdown="onHandlePointerDown"
            @pointermove="onHandlePointerMove"
            @pointerup="finishDrag"
            @pointercancel="finishDrag"
            @keydown="onHandleKeyDown"
          >
            ⋮⋮ Geser Footer
          </button>

          <div class="damkar-nudge-group">
            <button type="button" aria-label="Geser footer ke kiri" @click="nudgeFooter(-16, 0)">←</button>
            <button type="button" aria-label="Geser footer ke atas" @click="nudgeFooter(0, -16)">↑</button>
            <button type="button" aria-label="Geser footer ke bawah" @click="nudgeFooter(0, 16)">↓</button>
            <button type="button" aria-label="Geser footer ke kanan" @click="nudgeFooter(16, 0)">→</button>
            <button type="button" class="damkar-reset-btn" @click="resetFooterOffset">Reset</button>
          </div>
        </div>

        <div class="damkar-footer-movable" :style="footerInnerStyle">
          <div class="damkar-footer-grid">
            <div class="damkar-footer-col">
              <h3>{{ t("footer.addressTitle") || "OFFICE / COMMAND POST ADDRESS" }}</h3>
              <p>Jl. Jendral Sudirman, Bukit Karya Office Complex, 1st Floor, Meral District</p>

              <h3 class="damkar-mt">
                {{ t("footer.emergencyTitle") || "EMERGENCY CONTACTS" }}
              </h3>
              <ul class="damkar-contact-list">
                <li>0777 - 7364263</li>
                <li>0813-6816-184</li>
              </ul>
            </div>

            <div class="damkar-footer-col damkar-footer-social">
              <h3>{{ t("footer.socialTitle") || "MEDIA SOSIAL" }}</h3>
              <ul class="damkar-social-list">
                <li>@bpddamkarkarimun</li>
                <li>Instagram</li>
                <li>TikTok</li>
              </ul>
            </div>
          </div>

          <div class="damkar-footer-copy">© 2026 DAMKAR KARIMUN</div>
        </div>
      </div>
    </footer>

    <AccessibilityWidget />
  </div>
</template>

<style scoped>
.damkar-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.damkar-topbar {
  background: linear-gradient(90deg, #121048 0%, #5b0e1c 60%, #8f141b 100%);
  color: #ffffff;
  padding: 12px 16px;
}

.damkar-topbar-inner {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.damkar-brand {
  display: flex;
  flex-direction: column;
}

.damkar-brand-title {
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.02em;
}

.damkar-brand-sub {
  font-size: 11px;
  opacity: 0.88;
}

.damkar-main {
  flex: 1 0 auto;
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  padding: 24px 16px 40px;
  box-sizing: border-box;
}

.damkar-footer {
  background: linear-gradient(90deg, #121048 0%, #5b0e1c 60%, #8f141b 100%);
  color: #ffffff;
  padding: 28px 16px 36px;
  overflow: hidden;
}

.damkar-footer-container {
  width: 100%;
  max-width: 1120px;
  margin: 0 auto;
  box-sizing: border-box;
}

.damkar-footer-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.22);
}

.damkar-drag-handle {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 9999px;
  padding: 5px 12px;
  background: rgba(15, 23, 42, 0.45);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: grab;
  touch-action: none;
  user-select: none;
}

.damkar-drag-handle.is-dragging {
  cursor: grabbing;
  background: rgba(15, 23, 42, 0.85);
}

.damkar-nudge-group {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.damkar-nudge-group button {
  appearance: none;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 6px;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  background: rgba(255, 255, 255, 0.12);
  color: #ffffff;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.damkar-nudge-group button:hover {
  background: rgba(255, 255, 255, 0.24);
}

.damkar-footer-movable {
  will-change: transform;
  transition: transform 0.08s linear;
}

.damkar-footer-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.damkar-footer-col h3 {
  margin: 0 0 8px;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.damkar-footer-col p {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: rgba(255, 255, 255, 0.92);
}

.damkar-mt {
  margin-top: 16px !important;
}

.damkar-contact-list,
.damkar-social-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 6px;
  font-size: 13px;
}

.damkar-footer-social {
  justify-self: end;
  text-align: right;
}

.damkar-footer-copy {
  margin-top: 22px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.22);
  text-align: center;
  font-size: 12px;
  opacity: 0.88;
}

@media (max-width: 768px) {
  .damkar-footer-grid {
    grid-template-columns: 1fr;
  }

  .damkar-footer-social {
    justify-self: start;
    text-align: left;
  }
}
</style>