<!-- [Oultra29] Desktop Web App Shell Admin Utama Damkar Karimun -->
<script setup lang="ts">
import { ref } from "vue";
import AdminDashboardView, { type TabAdmin } from "../components/AdminDashboardView.vue";

defineProps<{
  brandName: string;
  platformLabel: string;
  localeLabel: string;
}>();

const emit = defineEmits<{
  (e: "switch-portal", portal: "pelapor" | "admin"): void;
  (e: "toggle-locale"): void;
}>();

const activeTab = ref<TabAdmin>("antrean");
const sidebarOpen = ref(true);
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-950 text-slate-100">
    <header class="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 lg:hidden"
            @click="sidebarOpen = !sidebarOpen"
          >
            Menu
          </button>
          <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-amber-500 text-xs font-black text-white">
            DK
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="text-sm font-extrabold tracking-tight text-white">{{ brandName }}</span>
              <span class="rounded-md border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300">
                Admin Utama Web App
              </span>
            </div>
            <p class="text-[11px] text-slate-400">{{ platformLabel }} · Pusat Komando Karimun</p>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            @click="emit('toggle-locale')"
          >
            {{ localeLabel }}
          </button>
          <button
            type="button"
            class="rounded-xl border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
            @click="emit('switch-portal', 'pelapor')"
          >
            Mode Pelapor
          </button>
        </div>
      </div>
    </header>

    <div class="mx-auto flex w-full max-w-[1440px] flex-1">
      <aside v-if="sidebarOpen" class="w-64 shrink-0 border-r border-slate-800 bg-slate-900/60 p-4">
        <p class="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500">Navigasi Komando</p>
        <nav class="mt-2 space-y-1">
          <button
            v-for="item in [
              { id: 'antrean', label: 'Antrean & Disposisi', badge: 'LIVE' },
              { id: 'armada', label: 'Armada & Posko', badge: '' },
              { id: 'arsip', label: 'Arsip & Audit', badge: '' },
            ]"
            :key="item.id"
            type="button"
            class="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs font-bold transition"
            :class="activeTab === item.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'"
            @click="activeTab = item.id as TabAdmin"
          >
            <span>{{ item.label }}</span>
            <span v-if="item.badge" class="text-[10px] opacity-80">{{ item.badge }}</span>
          </button>
        </nav>
        <div class="mt-6 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-[11px] text-slate-400">
          <p class="font-bold text-slate-200">Kontak Darurat Posko</p>
          <p class="mt-1">Telp: 0777-7364263</p>
          <p>WA: 0813-6896-184</p>
        </div>
      </aside>

      <main class="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <AdminDashboardView :active-tab="activeTab" @update:active-tab="activeTab = $event" />
      </main>
    </div>

    <footer class="border-t border-slate-800 bg-slate-900/90">
      <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-400 sm:px-6">
        <span>{{ brandName }} · Sistem Komando Web App Kabupaten Karimun</span>
        <span>Jl. Jenderal Sudirman, Bukit Karya Office Complex, Meral · © 2026</span>
      </div>
    </footer>
  </div>
</template>
