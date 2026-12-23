// [Oultra29] Klien API Modul Petugas Damkar Kabupaten Karimun
import 'dart:convert';
import 'dart:io';
import '../config/app_config.dart';
import '../models/akun_anggota_session.dart';
import '../models/petugas_models.dart';

class PetugasApiService {
  final HttpClient _client;
  String? _bearerToken;
  String _role = 'ANGGOTA';

  PetugasApiService({HttpClient? client}) : _client = client ?? HttpClient() {
    _client.connectionTimeout = AppConfig.requestTimeout;
  }

  void setToken(String? token) => _bearerToken = token;

  void setSession(AkunAnggotaSession? session) {
    if (session == null) {
      _bearerToken = null;
      _role = 'ANGGOTA';
      return;
    }
    _bearerToken = session.token;
    _role = session.role.toUpperCase();
  }

  Uri _uri(String path) => Uri.parse('${AppConfig.baseUrl}$path');

  Map<String, String> _headers() => {
        'Content-Type': 'application/json',
        'x-damkar-role': _role,
        if (_bearerToken != null && _bearerToken!.isNotEmpty)
          'Authorization': 'Bearer $_bearerToken',
      };

  Future<List<LaporanMasukPetugas>> ambilDaftarLaporan() async {
    final req = await _client.getUrl(_uri('/api/v1/reports')).timeout(AppConfig.requestTimeout);
    _headers().forEach(req.headers.set);
    final res = await req.close().timeout(AppConfig.requestTimeout);
    final body = await utf8.decoder.bind(res).join();
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw HttpException('Gagal memuat laporan (HTTP ${res.statusCode}): $body');
    }
    final decoded = jsonDecode(body);
    final list = decoded is List
        ? decoded
        : ((decoded is Map<String, dynamic> ? (decoded['data'] ?? decoded['reports']) : const []) as List);
    return list.whereType<Map<String, dynamic>>().map(LaporanMasukPetugas.fromJson).toList();
  }

  Future<void> updateStatusLaporan({
    required String reportId,
    required StatusPenangananPetugas status,
  }) async {
    final req = await _client
        .patchUrl(_uri('/api/v1/reports/$reportId/status'))
        .timeout(AppConfig.requestTimeout);
    _headers().forEach(req.headers.set);
    req.write(jsonEncode({'status': status.apiValue}));
    final res = await req.close().timeout(AppConfig.requestTimeout);
    final body = await utf8.decoder.bind(res).join();
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw HttpException('Gagal update status (HTTP ${res.statusCode}): $body');
    }
  }

  Future<void> kirimTelemetryGps(TelemetryGpsPetugas payload) async {
    final req = await _client
        .postUrl(_uri('/api/petugas/telemetry'))
        .timeout(AppConfig.requestTimeout);
    _headers().forEach(req.headers.set);
    req.write(jsonEncode(payload.toJson()));
    final res = await req.close().timeout(AppConfig.requestTimeout);
    final body = await utf8.decoder.bind(res).join();
    if (res.statusCode < 200 || res.statusCode >= 300) {
      throw HttpException('Gagal kirim GPS (HTTP ${res.statusCode}): $body');
    }
  }

  void dispose() => _client.close(force: true);
}
