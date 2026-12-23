// [Oultra29] Entrypoint Modul Petugas Damkar Kabupaten Karimun
import 'package:flutter/material.dart';
import 'config/app_config.dart';
import 'models/akun_anggota_session.dart';
import 'screens/anggota_login_screen.dart';
import 'screens/petugas_home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const DamkarPetugasApp());
}

class DamkarPetugasApp extends StatefulWidget {
  const DamkarPetugasApp({super.key});

  @override
  State<DamkarPetugasApp> createState() => _DamkarPetugasAppState();
}

class _DamkarPetugasAppState extends State<DamkarPetugasApp> {
  AkunAnggotaSession? _session;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Damkar Karimun Petugas',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF17124D)),
        useMaterial3: true,
      ),
      home: _session == null
          ? AnggotaLoginScreen(
              apiBaseUrl: AppConfig.baseUrl,
              onLoginSuccess: (session) => setState(() => _session = session),
            )
          : PetugasHomeScreen(session: _session, onLogout: () => setState(() => _session = null)),
    );
  }
}
