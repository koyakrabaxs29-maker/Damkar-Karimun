// [Oultra29] Entrypoint Modul Petugas Damkar Kabupaten Karimun
import 'package:flutter/material.dart';
import 'screens/petugas_home_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const DamkarPetugasApp());
}

class DamkarPetugasApp extends StatelessWidget {
  const DamkarPetugasApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Damkar Karimun Petugas',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF17124D)),
        useMaterial3: true,
      ),
      home: const PetugasHomeScreen(),
    );
  }
}