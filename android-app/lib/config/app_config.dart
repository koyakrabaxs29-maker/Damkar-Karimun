// [Oultra29] Konfigurasi Modul Petugas Damkar Kabupaten Karimun (Flutter)
class AppConfig {
  static const String baseUrl = String.fromEnvironment(
    'DAMKAR_API_BASE_URL',
    defaultValue: 'http://10.0.2.2:3000',
  );

  static const String poskoIndukNama = 'Posko Induk Meral';
  static const int gpsIntervalSeconds = 5;
  static const Duration requestTimeout = Duration(seconds: 12);
}