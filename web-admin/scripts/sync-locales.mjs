// [Oultra29] Sinkronisasi otomatis id.json <-> en.json (offline-safe + hook auto-translate opsional)
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const idPath = path.join(root, "src/locales/id.json");
const enPath = path.join(root, "src/locales/en.json");

const TERM_MAP = new Map([
  ["Selamat Datang", "Welcome"],
  ["Platform DIGITAL", "DIGITAL Platform"],
  ["Kategori Kejadian", "Incident Category"],
  ["Menunggu...", "Waiting..."],
  ["Normalisasi otomatis", "Auto-normalized"],
  ["Alamat Kantor / Posko", "Office / Command Post Address"],
  ["Kecamatan Meral", "Meral District"],
  ["Kontak Darurat", "Emergency Contacts"],
  ["Tracking Pergerakan Petugas Damkar", "Firefighter Movement Tracking"],
  ["PERINGATAN HUKUM: LARANGAN LAPORAN PALSU", "LEGAL WARNING: FALSE REPORTS PROHIBITED"],
  ["Dasar Hukum Tentang Laporan Palsu", "Legal Basis for False Reports"],
]);

function readJson(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const raw = fs.readFileSync(filePath, "utf8").replace(/^\uFEFF/, "");
  return JSON.parse(raw);
}

function writeJsonCrlf(filePath, data) {
  const json = JSON.stringify(data, null, 2).replace(/\r?\n/g, "\r\n") + "\r\n";
  fs.writeFileSync(filePath, json, "utf8");
}

function fallbackTranslate(value) {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (TERM_MAP.has(trimmed)) return TERM_MAP.get(trimmed);

  let out = value;
  for (const [idTerm, enTerm] of TERM_MAP.entries()) {
    out = out.split(idTerm).join(enTerm);
  }
  return out;
}

async function maybeRemoteTranslate(texts) {
  const endpoint = process.env.DAMKAR_TRANSLATE_ENDPOINT;
  if (!endpoint || !Array.isArray(texts) || texts.length === 0) return null;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "id", target: "en", texts }),
    });
    if (!res.ok) return null;
    const payload = await res.json();
    if (Array.isArray(payload?.translations) && payload.translations.length === texts.length) {
      return payload.translations;
    }
  } catch {
    // Offline-safe: jatuh ke fallback deterministik tanpa menggagalkan sync
  }
  return null;
}

function collectMissing(idObj, enObj, prefix = "", queue = []) {
  for (const [key, idVal] of Object.entries(idObj || {})) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (idVal && typeof idVal === "object" && !Array.isArray(idVal)) {
      if (!enObj[key] || typeof enObj[key] !== "object") enObj[key] = {};
      collectMissing(idVal, enObj[key], fullKey, queue);
    } else {
      const enVal = enObj?.[key];
      if (typeof enVal !== "string" || enVal.trim() === "") {
        queue.push({ parent: enObj, key, fullKey, idVal });
      }
    }
  }
  return queue;
}

const idData = readJson(idPath);
const enData = readJson(enPath);
const missing = collectMissing(idData, enData);

if (missing.length > 0) {
  const remote = await maybeRemoteTranslate(missing.map((m) => String(m.idVal ?? "")));
  missing.forEach((item, idx) => {
    if (typeof item.idVal !== "string") {
      item.parent[item.key] = item.idVal;
      return;
    }
    const remoteText = remote?.[idx];
    item.parent[item.key] =
      typeof remoteText === "string" && remoteText.trim()
        ? remoteText
        : fallbackTranslate(item.idVal);
  });
}

writeJsonCrlf(idPath, idData);
writeJsonCrlf(enPath, enData);
console.log(`[Oultra29] sync-locales selesai. Kunci disinkronkan otomatis: ${missing.length}`);