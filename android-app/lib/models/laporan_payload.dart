// [Oultra29] Model Data Laporan Damkar Kabupaten Karimun (Android / Flutter)

class LokasiGpsPayload {
  final double latitude;
  final double longitude;
  final double accuracyMeters;
  final bool isMockLocation;
  final DateTime capturedAt;

  LokasiGpsPayload({
    required this.latitude,
    required this.longitude,
    required this.accuracyMeters,
    required this.isMockLocation,
    required this.capturedAt,
  });

  Map<String, dynamic> toJson() => {
        'latitude': latitude,
        'longitude': longitude,
        'accuracy_meters': accuracyMeters,
        'is_mock_location': isMockLocation,
        'captured_at': capturedAt.toUtc().toIso8601String(),
      };
}

class PersetujuanUuItePayload {
  final bool disetujui;
  final String versiTeks;
  final DateTime waktuPersetujuan;

  PersetujuanUuItePayload({
    required this.disetujui,
    required this.versiTeks,
    required this.waktuPersetujuan,
  });

  Map<String, dynamic> toJson() => {
        'disetujui': disetujui,
        'versi_teks': versiTeks,
        'waktu_persetujuan': waktuPersetujuan.toUtc().toIso8601String(),
      };
}

class LaporanPengaduanPayload {
  final String clientReportId;
  final String nomorWhatsapp;
  final String kategoriKejadian;
  final String deskripsi;
  final LokasiGpsPayload lokasiGps;
  final List<String> mediaUrls;
  final PersetujuanUuItePayload persetujuanUuIte;
  final DateTime timestampKlien;

  LaporanPengaduanPayload({
    required this.clientReportId,
    required this.nomorWhatsapp,
    required this.kategoriKejadian,
    required this.deskripsi,
    required this.lokasiGps,
    this.mediaUrls = const [],
    required this.persetujuanUuIte,
    required this.timestampKlien,
  });

  Map<String, dynamic> toJson() => {
        'client_report_id': clientReportId,
        'nomor_whatsapp': nomorWhatsapp,
        'kategori_kejadian': kategoriKejadian,
        'deskripsi': deskripsi,
        'lokasi_gps': lokasiGps.toJson(),
        'media_urls': mediaUrls,
        'persetujuan_uu_ite': persetujuanUuIte.toJson(),
        'timestamp_klien': timestampKlien.toUtc().toIso8601String(),
      };
}