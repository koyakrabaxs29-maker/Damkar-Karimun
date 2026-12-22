<!-- [Oultra29] Desktop Shell Admin Utama dengan Navbar Beranda, Laporan, Personil, Dropdown Akun -->
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import AdminDashboardView, { type MenuAdminUtama } from "../components/AdminDashboardView.vue";

defineProps<{
  brandName: string;
  platformLabel: string;
  localeLabel: string;
}>();

const emit = defineEmits<{
  (e: "switch-portal", portal: "pelapor" | "admin"): void;
  (e: "toggle-locale"): void;
}>();

const activeMenu = ref<MenuAdminUtama>("beranda");
const accountMenuOpen = ref(false);
const accountModal = ref<"profile" | "pengaturan" | null>(null);
const toastMessage = ref("");
const autoSyncRealtime = ref(true);

function pilihMenu(menu: MenuAdminUtama): void {
  activeMenu.value = menu;
  accountMenuOpen.value = false;
}

function tampilkanNotif(msg: string): void {
  toastMessage.value = msg;
}

function bukaProfile(): void {
  accountMenuOpen.value = false;
  accountModal.value = "profile";
}

function bukaPengaturan(): void {
  accountMenuOpen.value = false;
  accountModal.value = "pengaturan";
}

function logoutAkun(): void {
  accountMenuOpen.value = false;
  accountModal.value = null;
  tampilkanNotif("Sesi Admin Utama ditutup. Mengalihkan ke Mode Pelapor...");
  emit("switch-portal", "pelapor");
}

function handleDocClick(event: MouseEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target?.closest("[data-admin-account-dropdown]")) {
    accountMenuOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener("click", handleDocClick);
});

onBeforeUnmount(() => {
  document.removeEventListener("click", handleDocClick);
});
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-950 text-slate-100">
    <!-- Navbar Utama Admin -->
    <header class="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/95 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <div class="flex items-center gap-6">
          <div class="flex items-center gap-3">
            <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-red-600 to-amber-500 text-xs font-black text-white">
              DK
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="text-sm font-extrabold tracking-tight text-white">{{ brandName }}</span>
                <span class="hidden rounded-md border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-300 sm:inline-block">
                  Admin Utama
                </span>
              </div>
              <p class="hidden text-[11px] text-slate-400 md:block">{{ platformLabel }}</p>
            </div>
          </div>

          <nav class="flex items-center gap-1.5" aria-label="Navigasi Admin Utama">
            <button
              type="button"
              class="rounded-xl px-3.5 py-2 text-xs font-bold transition"
              :class="activeMenu === 'beranda' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'"
              @click="pilihMenu('beranda')"
            >
              Beranda
            </button>
            <button
              type="button"
              class="rounded-xl px-3.5 py-2 text-xs font-bold transition"
              :class="activeMenu === 'laporan' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'"
              @click="pilihMenu('laporan')"
            >
              Laporan
            </button>
            <button
              type="button"
              class="rounded-xl px-3.5 py-2 text-xs font-bold transition"
              :class="activeMenu === 'personil' ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800'"
              @click="pilihMenu('personil')"
            >
              Personil
            </button>
          </nav>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700"
            @click="emit('toggle-locale')"
          >
            {{ localeLabel }}
          </button>

          <!-- Dropdown Akun -->
          <div class="relative" data-admin-account-dropdown>
            <button
              type="button"
              class="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-400/20"
              :aria-expanded="accountMenuOpen"
              @click.stop="accountMenuOpen = !accountMenuOpen"
            >
              <span>Akun</span>
              <span class="text-[10px]">▾</span>
            </button>

            <div
              v-if="accountMenuOpen"
              class="absolute right-0 mt-2 w-48 rounded-xl border border-slate-700 bg-slate-900 py-1.5 shadow-xl"
            >
              <button
                type="button"
                class="block w-full px-4 py-2 text-left text-xs font-semibold text-slate-200 hover:bg-slate-800"
                @click="bukaProfile"
              >
                Profile
              </button>
              <button
                type="button"
                class="block w-full px-4 py-2 text-left text-xs font-semibold text-slate-200 hover:bg-slate-800"
                @click="bukaPengaturan"
              >
                Pengaturan
              </button>
              <div class="my-1 border-t border-slate-800" />
              <button
                type="button"
                class="block w-full px-4 py-2 text-left text-xs font-bold text-rose-300 hover:bg-rose-950/60"
                @click="logoutAkun"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Workspace Utama -->
    <main class="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
      <div
        v-if="toastMessage"
        class="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-400/40 bg-amber-950/40 px-4 py-2.5 text-xs font-semibold text-amber-200"
      >
        <span>{{ toastMessage }}</span>
        <button type="button" class="text-amber-300 hover:underline" @click="toastMessage = ''">Tutup</button>
      </div>

      <AdminDashboardView
        :active-menu="activeMenu"
        @update:active-menu="activeMenu = $event"
        @notify="tampilkanNotif"
      />
    </main>

    <!-- Modal Profile / Pengaturan Akun -->
    <div
      v-if="accountModal"
      class="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      @click.self="accountModal = null"
    >
      <div class="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 text-slate-100 shadow-2xl">
        <template v-if="accountModal === 'profile'">
          <h3 class="text-base font-extrabold text-white">Profile Admin Utama</h3>
          <p class="mt-2 text-xs text-slate-300">Nama: Muhammad Harith (Oultra29)</p>
          <p class="mt-1 text-xs text-slate-400">Peran: Admin Aplikasi · Posko Induk Meral, Kab. Karimun</p>
        </template>
        <template v-else>
          <h3 class="text-base font-extrabold text-white">Pengaturan Komando</h3>
          <label class="mt-3 flex items-center justify-between gap-3 text-xs text-slate-300">
            <span>Sinkronisasi Berita Acara Real-Time</span>
            <input v-model="autoSyncRealtime" type="checkbox" class="h-4 w-4 accent-amber-400" />
          </label>
        </template>
        <div class="mt-4 flex justify-end">
          <button
            type="button"
            class="rounded-xl bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950"
            @click="accountModal = null"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>

    <!-- Footer Lebar Admin -->
    <footer class="border-t border-slate-800 bg-slate-900/90">
      <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-slate-400 sm:px-6">
        <span>{{ brandName }} · Pusat Komando Kabupaten Karimun</span>
        <span>Jl. Jenderal Sudirman, Bukit Karya Office Complex, Meral · © 2026</span>
      </div>
    </footer>
  </div>
</template>
