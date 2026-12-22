// [Oultra29] Layar Utama Modul Petugas (On-Duty, Daftar Laporan & Status GPS)
import 'dart:async';
import 'package:flutter/material.dart';
import '../config/app_config.dart';
import '../models/petugas_models.dart';
import '../services/petugas_api_service.dart';

class PetugasHomeScreen extends StatefulWidget {
  const PetugasHomeScreen({super.key});

  @override
  State<PetugasHomeScreen> createState() => _PetugasHomeScreenState();
}

class _PetugasHomeScreenState extends State<PetugasHomeScreen> {
  final PetugasApiService _api = PetugasApiService();
  bool _onDuty = false;
  bool _loading = false;
  String? _error;
  List<LaporanMasukPetugas> _laporan = const [];
  Timer? _telemetryTimer;

  @override
  void initState() {
    super.initState();
    _muatLaporan();
  }

  @override
  void dispose() {
    _telemetryTimer?.cancel();
    _api.dispose();
    super.dispose();
  }

  Future<void> _muatLaporan() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final items = await _api.ambilDaftarLaporan();
      if (!mounted) return;
      setState(() => _laporan = items);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _toggleOnDuty(bool value) {
    setState(() => _onDuty = value);
    _telemetryTimer?.cancel();
    if (value) {
      _telemetryTimer = Timer.periodic(
        const Duration(seconds: AppConfig.gpsIntervalSeconds),
        (_) => _kirimPingTelemetry(),
      );
    }
  }

  Future<void> _kirimPingTelemetry() async {
    // TODO: hubungkan ke Geolocator / Foreground Service Android untuk koordinat real-time.
    final ping = TelemetryGpsPetugas(
      petugasId: 'ketua-tim-meral-01',
      namaKetuaTim: 'Ketua Tim On Duty',
      poskoAsal: AppConfig.poskoIndukNama,
      onDuty: true,
      latitude: 0.9900,
      longitude: 104.3700,
      accuracyMeters: 12,
      recordedAt: DateTime.now(),
    );
    try {
      await _api.kirimTelemetryGps(ping);
    } catch (_) {
      // Antrean retry lokal akan ditambahkan bersama integrasi background GPS.
    }
  }

  Future<void> _ubahStatus(LaporanMasukPetugas item, StatusPenangananPetugas next) async {
    try {
      await _api.updateStatusLaporan(reportId: item.id, status: next);
      await _muatLaporan();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Damkar Karimun — Petugas'),
        actions: [
          IconButton(onPressed: _muatLaporan, icon: const Icon(Icons.refresh)),
        ],
      ),
      body: Column(
        children: [
          SwitchListTile(
            title: const Text('Status On Duty (Ketua Tim)'),
            subtitle: Text(_onDuty ? 'Aktif — Siaran GPS ke \' : 'Off Duty'),
            value: _onDuty,
            onChanged: _toggleOnDuty,
          ),
          if (_error != null)
            Padding(
              padding: const EdgeInsets.all(12),
              child: Text(_error!, style: const TextStyle(color: Colors.red)),
            ),
          Expanded(
            child: _loading && _laporan.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : ListView.builder(
                    itemCount: _laporan.length,
                    itemBuilder: (_, i) {
                      final item = _laporan[i];
                      return Card(
                        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                        child: ListTile(
                          title: Text('\ • \'),
                          subtitle: Text('\\nWA: \'),
                          isThreeLine: true,
                          trailing: PopupMenuButton<StatusPenangananPetugas>(
                            onSelected: (next) => _ubahStatus(item, next),
                            itemBuilder: (_) => StatusPenangananPetugas.values
                                .map((s) => PopupMenuItem(value: s, child: Text(s.apiValue)))
                                .toList(),
                          ),
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}