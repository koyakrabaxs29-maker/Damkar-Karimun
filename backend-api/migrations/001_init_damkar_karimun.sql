-- [Oultra29] Migrasi Awal Sistem Pengaduan Damkar Kabupaten Karimun
-- Target: PostgreSQL 15+ dengan PostGIS

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Manajemen Akun Personil & Admin Pusat
CREATE TABLE IF NOT EXISTS personil (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nrp_nip VARCHAR(32) UNIQUE NOT NULL,
    nama_lengkap VARCHAR(120) NOT NULL,
    nomor_whatsapp VARCHAR(20) NOT NULL,
    role_akses VARCHAR(24) NOT NULL CHECK (role_akses IN ('ADMIN_UTAMA', 'KOMANDAN', 'PERSONIL_LAPANGAN')),
    pos_damkar VARCHAR(80) NOT NULL DEFAULT 'Pos Utama Tanjung Balai Karimun',
    sedang_piket BOOLEAN NOT NULL DEFAULT FALSE,
    aktif BOOLEAN NOT NULL DEFAULT TRUE,
    fcm_token TEXT,
    fcm_updated_at TIMESTAMPTZ,
    dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_personil_aktif_role ON personil (aktif, role_akses);

-- 2. Tabel Utama Laporan Pengaduan Warga (Tanpa Registrasi + WA + GPS Wajib)
CREATE TABLE IF NOT EXISTS laporan_pengaduan (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_report_id UUID UNIQUE NOT NULL,
    nomor_whatsapp VARCHAR(20) NOT NULL,
    kategori_kejadian VARCHAR(32) NOT NULL CHECK (
        kategori_kejadian IN (
            'KEBAKARAN_BANGUNAN',
            'KEBAKARAN_LAHAN',
            'KEBAKARAN_KENDARAAN',
            'EVAKUASI_HEWAN',
            'PENYELAMATAN_LAINNYA'
        )
    ),
    deskripsi TEXT NOT NULL,
    lokasi_gps GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    accuracy_meters DOUBLE PRECISION NOT NULL CHECK (accuracy_meters >= 0),
    is_mock_location BOOLEAN NOT NULL DEFAULT FALSE,
    gps_captured_at TIMESTAMPTZ NOT NULL,
    media_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
    uu_ite_disetujui BOOLEAN NOT NULL DEFAULT TRUE,
    uu_ite_versi VARCHAR(32) NOT NULL DEFAULT 'UU_ITE_KARIMUN_V1',
    uu_ite_waktu_setuju TIMESTAMPTZ NOT NULL,
    status_laporan VARCHAR(24) NOT NULL DEFAULT 'MENUNGGU_VERIFIKASI' CHECK (
        status_laporan IN (
            'MENUNGGU_VERIFIKASI',
            'BROADCAST_PERSONIL',
            'MENUJU_LOKASI',
            'SELESAI',
            'LAPORAN_PALSU'
        )
    ),
    catatan_verifikasi TEXT,
    diverifikasi_oleh UUID REFERENCES personil(id),
    timestamp_klien TIMESTAMPTZ NOT NULL,
    diterima_server_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_laporan_lokasi_gist ON laporan_pengaduan USING GIST (lokasi_gps);
CREATE INDEX IF NOT EXISTS idx_laporan_status_waktu ON laporan_pengaduan (status_laporan, diterima_server_pada DESC);
CREATE INDEX IF NOT EXISTS idx_laporan_wa_waktu ON laporan_pengaduan (nomor_whatsapp, diterima_server_pada DESC);
CREATE INDEX IF NOT EXISTS idx_laporan_mock_gps ON laporan_pengaduan (is_mock_location) WHERE is_mock_location = TRUE;

-- 3. Log GPS Pelapor (Jejak Audit Anti-Laporan Palsu)
CREATE TABLE IF NOT EXISTS log_gps_pelapor (
    id BIGSERIAL PRIMARY KEY,
    laporan_id UUID NOT NULL REFERENCES laporan_pengaduan(id) ON DELETE CASCADE,
    sumber_log VARCHAR(24) NOT NULL CHECK (sumber_log IN ('SUBMIT_AWAL', 'UPDATE_BACKGROUND', 'VERIFIKASI_ADMIN')),
    lokasi_gps GEOGRAPHY(POINT, 4326) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    accuracy_meters DOUBLE PRECISION NOT NULL,
    is_mock_location BOOLEAN NOT NULL DEFAULT FALSE,
    device_fingerprint VARCHAR(128),
    ip_address INET,
    diakses_oleh UUID REFERENCES personil(id),
    dicatat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_log_gps_laporan ON log_gps_pelapor (laporan_id, dicatat_pada DESC);

-- 4. Berita Acara Kejadian (Terkunci Saat Finalisasi)
CREATE TABLE IF NOT EXISTS berita_acara_kejadian (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nomor_ba VARCHAR(64) UNIQUE NOT NULL,
    laporan_id UUID UNIQUE NOT NULL REFERENCES laporan_pengaduan(id) ON DELETE RESTRICT,
    tanggal_kejadian TIMESTAMPTZ NOT NULL,
    lokasi_uraian TEXT NOT NULL,
    kronologi TEXT NOT NULL,
    tindakan_pemadaman TEXT NOT NULL,
    dugaan_penyebab TEXT,
    taksiran_kerugian TEXT,
    korban_jiwa INT NOT NULL DEFAULT 0,
    korban_luka INT NOT NULL DEFAULT 0,
    armada_dikerahkan JSONB NOT NULL DEFAULT '[]'::jsonb,
    personil_terlibat JSONB NOT NULL DEFAULT '[]'::jsonb,
    status_dokumen VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status_dokumen IN ('DRAFT', 'FINAL')),
    dibuat_oleh UUID NOT NULL REFERENCES personil(id),
    disahkan_oleh UUID REFERENCES personil(id),
    disahkan_pada TIMESTAMPTZ,
    dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    diperbarui_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Acknowledgement Notifikasi Seluruh Personil (Termasuk Off-Duty)
CREATE TABLE IF NOT EXISTS notifikasi_ack_personil (
    id BIGSERIAL PRIMARY KEY,
    laporan_id UUID NOT NULL REFERENCES laporan_pengaduan(id) ON DELETE CASCADE,
    personil_id UUID NOT NULL REFERENCES personil(id) ON DELETE CASCADE,
    sedang_piket_saat_notif BOOLEAN NOT NULL,
    fcm_message_id VARCHAR(128),
    status_respon VARCHAR(24) NOT NULL DEFAULT 'TERKIRIM' CHECK (
        status_respon IN ('TERKIRIM', 'DITERIMA', 'MENUJU_LOKASI', 'TIBA', 'TIDAK_RESPON')
    ),
    dikirim_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    direspon_pada TIMESTAMPTZ,
    UNIQUE (laporan_id, personil_id)
);

CREATE INDEX IF NOT EXISTS idx_ack_laporan_respon ON notifikasi_ack_personil (laporan_id, status_respon);

-- 6. View Rekap Laporan (Harian, Mingguan, Bulanan, Tahunan)
CREATE OR REPLACE VIEW v_rekap_laporan_harian AS
SELECT
    DATE_TRUNC('day', diterima_server_pada AT TIME ZONE 'Asia/Jakarta')::date AS periode_hari,
    kategori_kejadian,
    COUNT(*) AS total_laporan,
    COUNT(*) FILTER (WHERE status_laporan = 'SELESAI') AS total_selesai,
    COUNT(*) FILTER (WHERE status_laporan = 'LAPORAN_PALSU') AS total_laporan_palsu,
    COUNT(*) FILTER (WHERE is_mock_location = TRUE) AS total_indikasi_mock_gps
FROM laporan_pengaduan
GROUP BY 1, 2;

CREATE OR REPLACE VIEW v_rekap_laporan_mingguan AS
SELECT
    DATE_TRUNC('week', diterima_server_pada AT TIME ZONE 'Asia/Jakarta')::date AS awal_minggu,
    kategori_kejadian,
    COUNT(*) AS total_laporan,
    COUNT(*) FILTER (WHERE status_laporan = 'SELESAI') AS total_selesai,
    COUNT(*) FILTER (WHERE status_laporan = 'LAPORAN_PALSU') AS total_laporan_palsu,
    COUNT(*) FILTER (WHERE is_mock_location = TRUE) AS total_indikasi_mock_gps
FROM laporan_pengaduan
GROUP BY 1, 2;

CREATE OR REPLACE VIEW v_rekap_laporan_bulanan AS
SELECT
    DATE_TRUNC('month', diterima_server_pada AT TIME ZONE 'Asia/Jakarta')::date AS awal_bulan,
    kategori_kejadian,
    COUNT(*) AS total_laporan,
    COUNT(*) FILTER (WHERE status_laporan = 'SELESAI') AS total_selesai,
    COUNT(*) FILTER (WHERE status_laporan = 'LAPORAN_PALSU') AS total_laporan_palsu,
    COUNT(*) FILTER (WHERE is_mock_location = TRUE) AS total_indikasi_mock_gps
FROM laporan_pengaduan
GROUP BY 1, 2;

CREATE OR REPLACE VIEW v_rekap_laporan_tahunan AS
SELECT
    EXTRACT(YEAR FROM diterima_server_pada AT TIME ZONE 'Asia/Jakarta')::int AS tahun,
    kategori_kejadian,
    COUNT(*) AS total_laporan,
    COUNT(*) FILTER (WHERE status_laporan = 'SELESAI') AS total_selesai,
    COUNT(*) FILTER (WHERE status_laporan = 'LAPORAN_PALSU') AS total_laporan_palsu,
    COUNT(*) FILTER (WHERE is_mock_location = TRUE) AS total_indikasi_mock_gps
FROM laporan_pengaduan
GROUP BY 1, 2;