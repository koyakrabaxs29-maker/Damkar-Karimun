// [Oultra29] Skrip sinkronisasi & terjemahan otomatis kamus i18n
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const LOCALES_DIR = path.join(ROOT, 'src', 'locales');
const CACHE_PATH = path.join(ROOT, 'scripts', '.locales-cache.json');
const SOURCE_LOCALE = 'id';

const args = process.argv.slice(2);
const targetsArg = args.find((a) => a.startsWith('--targets='));
const TARGET_LOCALES = (targetsArg ? targetsArg.split('=')[1] : 'en')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const CHECK_ONLY = args.includes('--check');
const API_URL = process.env.TRANSLATE_API_URL || 'https://api.mymemory.translated.net/get';

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function flattenObj(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      flattenObj(v, key, out);
    } else {
      out[key] = String(v ?? '');
    }
  }
  return out;
}

function unflattenObj(flat) {
  const root = {};
  for (const [key, val] of Object.entries(flat)) {
    const parts = key.split('.');
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p];
    }
    cur[parts[parts.length - 1]] = val;
  }
  return root;
}

function protectPlaceholders(text) {
  const tokens = [];
  const masked = text.replace(/\{[^}]+\}/g, (match) => {
    const token = `ZZTOKEN${tokens.length}ZZ`;
    tokens.push({ token, match });
    return token;
  });
  return { masked, tokens };
}

function restorePlaceholders(text, tokens) {
  let out = text;
  for (const { token, match } of tokens) {
    out = out.replaceAll(token, match);
  }
  return out;
}

async function translateText(text, sourceLang, targetLang) {
  const { masked, tokens } = protectPlaceholders(text);
  try {
    const url = new URL(API_URL);
    url.searchParams.set('q', masked);
    url.searchParams.set('langpair', `${sourceLang}|${targetLang}`);

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const translated = data?.responseData?.translatedText;
    if (!translated) throw new Error('Empty responseData');
    return restorePlaceholders(translated, tokens);
  } catch {
    return text;
  }
}

function loadJsonSafe(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

function writeJson(filePath, obj) {
  const content = JSON.stringify(obj, null, 2).replace(/\n/g, '\r\n') + '\r\n';
  fs.writeFileSync(filePath, content, { encoding: 'utf8' });
}

async function main() {
  const sourcePath = path.join(LOCALES_DIR, `${SOURCE_LOCALE}.json`);
  const sourceFlat = flattenObj(loadJsonSafe(sourcePath));
  const cache = loadJsonSafe(CACHE_PATH);
  let missingCount = 0;

  for (const target of TARGET_LOCALES) {
    const targetPath = path.join(LOCALES_DIR, `${target}.json`);
    const targetFlat = flattenObj(loadJsonSafe(targetPath));
    const cacheKey = `${SOURCE_LOCALE}->${target}`;
    cache[cacheKey] = cache[cacheKey] || {};
    const nextFlat = {};

    for (const [key, srcText] of Object.entries(sourceFlat)) {
      const srcHash = sha256(srcText);
      const prev = cache[cacheKey][key];
      const hasExisting = Object.prototype.hasOwnProperty.call(targetFlat, key);
      const needsUpdate = !hasExisting || !prev || prev.hash !== srcHash;

      if (!needsUpdate) {
        nextFlat[key] = targetFlat[key];
        continue;
      }

      missingCount++;
      if (CHECK_ONLY) continue;

      const translated = await translateText(srcText, SOURCE_LOCALE, target);
      nextFlat[key] = translated;
      cache[cacheKey][key] = { hash: srcHash, updatedAt: new Date().toISOString() };
    }

    if (!CHECK_ONLY) {
      writeJson(targetPath, unflattenObj(nextFlat));
    }
  }

  if (!CHECK_ONLY) {
    writeJson(CACHE_PATH, cache);
    console.log(`[Oultra29] Sync locales selesai. Kunci diproses: ${missingCount}`);
  } else {
    console.log(`[Oultra29] Check locales: ${missingCount} kunci perlu diperbarui.`);
    if (missingCount > 0) process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error('[Oultra29] Gagal sync locales:', err);
  process.exit(1);
});