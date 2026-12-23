// [Oultra29] Smoke test antarmuka Petugas Damkar Karimun
import 'package:flutter_test/flutter_test.dart';
import 'package:damkar_karimun_petugas/main.dart';

void main() {
  testWidgets('DamkarPetugasApp renders header and On Duty toggle', (WidgetTester tester) async {
    await tester.pumpWidget(const DamkarPetugasApp());
    await tester.pump();

    expect(find.text('Damkar Karimun — Petugas'), findsOneWidget);
    expect(find.text('Status On Duty (Ketua Tim)'), findsOneWidget);
  });
}
