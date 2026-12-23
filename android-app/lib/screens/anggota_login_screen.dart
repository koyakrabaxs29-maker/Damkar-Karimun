// [Oultra29] Layar login anggota Damkar (wajib NIP & Nama Lengkap dari Admin Utama)
import 'dart:convert';
import 'dart:io';
import 'package:flutter/material.dart';
import '../models/akun_anggota_session.dart';

class AnggotaLoginScreen extends StatefulWidget {
  const AnggotaLoginScreen({
    super.key,
    required this.apiBaseUrl,
    required this.onLoginSuccess,
  });

  final String apiBaseUrl;
  final void Function(AkunAnggotaSession session) onLoginSuccess;

  @override
  State<AnggotaLoginScreen> createState() => _AnggotaLoginScreenState();
}

class _AnggotaLoginScreenState extends State<AnggotaLoginScreen> {
  final _namaController = TextEditingController();
  final _nipController = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _namaController.dispose();
    _nipController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final nama = _namaController.text.trim();
    final nip = _nipController.text.replaceAll(RegExp(r'\D+'), '').trim();
    if (nama.length < 3 || nip.length < 8) {
      setState(() => _error = 'Nama Lengkap (min. 3 huruf) dan NIP (min. 8 digit) wajib diisi.');
      return;
    }

    setState(() {
      _loading = true;
      _error = null;
    });

    final client = HttpClient();
    try {
      final uri = Uri.parse('${widget.apiBaseUrl}/api/v1/auth/anggota-login');
      final req = await client.postUrl(uri);
      req.headers.set(HttpHeaders.contentTypeHeader, 'application/json');
      req.write(jsonEncode({'nip': nip, 'namaLengkap': nama}));
      final res = await req.close();
      final bodyText = await res.transform(utf8.decoder).join();
      final body = jsonDecode(bodyText) as Map<String, dynamic>;

      if (res.statusCode < 200 || res.statusCode >= 300 || body['ok'] != true) {
        throw Exception(body['message'] ?? 'Login ditolak (HTTP ${res.statusCode}).');
      }

      final session = AkunAnggotaSession.fromLoginResponse(body);
      if (!mounted) return;
      widget.onLoginSuccess(session);
    } catch (e) {
      if (!mounted) return;
      setState(() => _error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      client.close();
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF090D1F),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Container(
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: const Color(0xFF101730),
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(color: Colors.white12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Text(
                      'DAMKAR KARIMUN',
                      style: TextStyle(
                        color: Color(0xFFFBBF24),
                        fontWeight: FontWeight.w800,
                        fontSize: 13,
                        letterSpacing: 1.1,
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Masuk Personil Android',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    const SizedBox(height: 6),
                    const Text(
                      'Gunakan Nama Lengkap dan NIP yang telah didaftarkan Admin Utama.',
                      style: TextStyle(color: Colors.white60, fontSize: 12),
                    ),
                    const SizedBox(height: 20),
                    TextField(
                      controller: _namaController,
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        labelText: 'Nama Lengkap',
                        labelStyle: TextStyle(color: Colors.white70),
                        border: OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 14),
                    TextField(
                      controller: _nipController,
                      keyboardType: TextInputType.number,
                      style: const TextStyle(color: Colors.white),
                      decoration: const InputDecoration(
                        labelText: 'NIP Anggota',
                        labelStyle: TextStyle(color: Colors.white70),
                        border: OutlineInputBorder(),
                      ),
                    ),
                    if (_error != null) ...[
                      const SizedBox(height: 12),
                      Text(
                        _error!,
                        style: const TextStyle(color: Color(0xFFF87171), fontSize: 12),
                      ),
                    ],
                    const SizedBox(height: 18),
                    ElevatedButton(
                      onPressed: _loading ? null : _submit,
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFFBBF24),
                        foregroundColor: const Color(0xFF0F172A),
                        padding: const EdgeInsets.symmetric(vertical: 14),
                      ),
                      child: Text(
                        _loading ? 'Memverifikasi...' : 'Masuk',
                        style: const TextStyle(fontWeight: FontWeight.w800),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
