// [Oultra29] Model Operasional Modul Petugas (Shift, Laporan Masuk, Telemetry GPS)
enum StatusPenangananPetugas {
  menunggu('MENUNGGU'),
  diterima('DITERIMA'),
  menujuLokasi('MENUJU_LOKASI'),
  tiba('TIBA'),
  selesai('SELESAI');

  final String apiValue;
  const StatusPenangananPetugas(this.apiValue);

  static StatusPenangananPetugas fromApi(String? raw) {
    switch ((raw ?? '').toUpperCase()) {
      case 'DITERIMA':
        return StatusPenangananPetugas.diterima;
      case 'MENUJU_LOKASI':
      case 'BERANGKAT':
        return StatusPenangananPetugas.menujuLokasi;
      case 'TIBA':
        return StatusPenangananPetugas.tiba;
      case 'SELESAI':
        return StatusPenangananPetugas.selesai;
      default:
        return StatusPenangananPetugas.menunggu;
    }
  }
}

class LaporanMasukPetugas {
  final String id;
  final String kategoriKejadian;
  final String deskripsi;
  final String nomorWhatsapp;
  final double latitude;
  final double longitude;
  final double accuracyMeters;
  final List<String> mediaUrls;
  final StatusPenangananPetugas status;
  final DateTime dibuatPada;

  LaporanMasukPetugas({
    required this.id,
    required this.kategoriKejadian,
    required this.deskripsi,
    required this.nomorWhatsapp,
    required this.latitude,
    required this.longitude,
    required this.accuracyMeters,
    required this.mediaUrls,
    required this.status,
    required this.dibuatPada,
  });

  factory LaporanMasukPetugas.fromJson(Map<String, dynamic> json) {
    final gps = (json['lokasi_gps'] as Map<String, dynamic>?) ?? const {};
    return LaporanMasukPetugas(
      id: (json['id'] ?? json['client_report_id'] ?? '').toString(),
      kategoriKejadian: (json['kategori_kejadian'] ?? 'DARURAT').toString(),
      deskripsi: (json['deskripsi'] ?? '').toString(),
      nomorWhatsapp: (json['nomor_whatsapp'] ?? '').toString(),
      latitude: ((gps['latitude'] ?? json['latitude'] ?? 0) as num).toDouble(),
      longitude: ((gps['longitude'] ?? json['longitude'] ?? 0) as num).toDouble(),
      accuracyMeters: ((gps['accuracy_meters'] ?? json['accuracy_meters'] ?? 0) as num).toDouble(),
      mediaUrls: ((json['media_urls'] as List?) ?? const []).map((e) => e.toString()).toList(),
      status: StatusPenangananPetugas.fromApi(json['status']?.toString()),
      dibuatPada: DateTime.tryParse((json['timestamp_klien'] ?? json['created_at'] ?? '').toString())?.toLocal() ?? DateTime.now(),
    );
  }
}

class TelemetryGpsPetugas {
  final String petugasId;
  final String namaKetuaTim;
  final String poskoAsal;
  final bool onDuty;
  final String? activeReportId;
  final double latitude;
  final double longitude;
  final double accuracyMeters;
  final double? speedMps;
  final double? headingDeg;
  final DateTime recordedAt;

  TelemetryGpsPetugas({
    required this.petugasId,
    required this.namaKetuaTim,
    required this.poskoAsal,
    required this.onDuty,
    this.activeReportId,
    required this.latitude,
    required this.longitude,
    required this.accuracyMeters,
    this.speedMps,
    this.headingDeg,
    required this.recordedAt,
  });

  Map<String, dynamic> toJson() => {
        'petugas_id': petugasId,
        'nama_ketua_tim': namaKetuaTim,
        'posko_asal': poskoAsal,
        'on_duty': onDuty,
        'active_report_id': activeReportId,
        'latitude': latitude,
        'longitude': longitude,
        'accuracy_meters': accuracyMeters,
        'speed_mps': speedMps,
        'heading_deg': headingDeg,
        'recorded_at': recordedAt.toUtc().toIso8601String(),
      };
}