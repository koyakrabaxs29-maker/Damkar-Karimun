<!-- [Oultra29] Komponen Language Switcher untuk modul pelapor Damkar Karimun -->
<script setup lang="ts">
import { useAppLocale, type AppLocale } from '../i18n';

const { locale, setLocale, t } = useAppLocale();

function onLocaleChange(event: Event): void {
  const select = event.target as HTMLSelectElement;
  const next = (select.value === 'en' ? 'en' : 'id') as AppLocale;
  setLocale(next);
}
</script>

<template>
  <div class="inline-flex items-center gap-2">
    <label for="damkar-lang-select" class="text-sm font-medium text-slate-700">
      {{ t('common.language') }}
    </label>
    <select
      id="damkar-lang-select"
      :value="locale"
      :aria-label="t('common.language')"
      class="rounded border border-slate-300 bg-white px-2.5 py-1 text-sm text-slate-900"
      @change="onLocaleChange"
    >
      <option value="id">ID</option>
      <option value="en">EN</option>
    </select>
  </div>
</template>