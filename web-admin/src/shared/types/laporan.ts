// [Oultra29] Kontrak Tipe Data Laporan Damkar Kabupaten Karimun

export type KategoriKejadian =
  | 'KEBAKARAN_BANGUNAN'
  | 'KEBAKARAN_LAHAN'
  | 'KEBAKARAN_KENDARAAN'
  | 'EVAKUASI_HEWAN'
  | 'PENYELAMATAN_LAINNYA';

export type StatusLaporan =
  | 'MENUNGGU_VERIFIKASI'
  | 'BROADCAST_PERSONIL'
  | 'MENUJU_LOKASI'
  | 'SELESAI'
  | 'LAPORAN_PALSU';

export interface LokasiGpsPayload {
  latitude: number;
  longitude: number;
  accuracy_meters: number;
  is_mock_location: boolean;
  captured_at: string;
}

export interface PersetujuanUuItePayload {
  disetujui: true;
  versi_teks: string;
  waktu_persetujuan: string;
}

export interface LaporanPengaduanPayload {
  client_report_id: string;
  nama_pelapor?: string;
  nomor_whatsapp: string;
  kategori_kejadian: KategoriKejadian;
  deskripsi: string;
  lokasi_gps: LokasiGpsPayload;
  media_urls?: string[];
  persetujuan_uu_ite: PersetujuanUuItePayload;
  timestamp_klien: string;
}

export const PERINGATAN_UU_ITE_V1 = {
  versi: 'UU_ITE_KARIMUN_V1',
  judul: 'PERINGATAN HUKUM: LARANGAN LAPORAN PALSU',
  isi: 'Dengan mengirim laporan ini, Anda menyatakan bahwa kejadian yang dilaporkan adalah benar. Penyampaian laporan palsu atau informasi bohong yang menimbulkan kerugian atau kepanikan publik dapat dikenakan sanksi pidana sesuai ketentuan UU ITE yang berlaku. Lokasi GPS terakhir perangkat Anda direkam otomatis untuk keperluan verifikasi dan penindakan.'
} as const;
