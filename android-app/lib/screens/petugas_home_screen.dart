// [Oultra29] Layar Utama Modul Petugas (On-Duty, Daftar Laporan & Status GPS)
import 'dart:async';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import '../config/app_config.dart';
import '../models/akun_anggota_session.dart';
import '../models/petugas_models.dart';
import '../services/petugas_api_service.dart';

class PetugasHomeScreen extends StatefulWidget {
  const PetugasHomeScreen({
    super.key,
    this.session,
    this.onLogout,
  });

  final AkunAnggotaSession? session;
  final VoidCallback? onLogout;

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
    _api.setSession(widget.session);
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

  Future<(double lat, double lng, double accuracy)> _ambilKoordinatAman() async {
    try {
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) return (0.9900, 104.3700, 12.0);

      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        return (0.9900, 104.3700, 12.0);
      }

      final pos = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 6),
        ),
      );
      return (pos.latitude, pos.longitude, pos.accuracy);
    } catch (_) {
      return (0.9900, 104.3700, 12.0);
    }
  }

  Future<void> _kirimPingTelemetry() async {
    final (lat, lng, accuracy) = await _ambilKoordinatAman();
    final ping = TelemetryGpsPetugas(
      petugasId: 'ketua-tim-meral-01',
      namaKetuaTim: 'Ketua Tim On Duty',
      poskoAsal: AppConfig.poskoIndukNama,
      onDuty: true,
      latitude: lat,
      longitude: lng,
      accuracyMeters: accuracy,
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
          if (widget.onLogout != null)
            IconButton(
              tooltip: 'Keluar',
              onPressed: widget.onLogout,
              icon: const Icon(Icons.logout),
            ),
        ],
      ),
      body: Column(
        children: [
          if (widget.session != null)
            ListTile(
              dense: true,
              title: Text('${widget.session!.namaLengkap} • ${widget.session!.role}'),
              subtitle: Text('NIP: ${widget.session!.nip} • ${widget.session!.poskoAsal}'),
            ),
          SwitchListTile(
            title: const Text('Status On Duty (Petugas Lapangan)'),
            subtitle: Text(_onDuty ? 'Aktif — Siaran GPS ke ${AppConfig.baseUrl}' : 'Off Duty'),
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
                          title: Text('${item.id} • ${item.kategoriKejadian}'),
                          subtitle: Text('${item.deskripsi}\nWA: ${item.nomorWhatsapp}'),
                          isThreeLine: true,
                          trailing: (widget.session?.isKetuaTim ?? false)
                              ? PopupMenuButton<StatusPenangananPetugas>(
                                  onSelected: (next) => _ubahStatus(item, next),
                                  itemBuilder: (_) => StatusPenangananPetugas.values
                                      .map((s) => PopupMenuItem(value: s, child: Text(s.apiValue)))
                                      .toList(),
                                )
                              : const Chip(label: Text('Ketua Tim')),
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