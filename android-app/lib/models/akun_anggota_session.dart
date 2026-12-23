// [Oultra29] Model sesi login anggota Damkar berbasis NIP & Nama Lengkap
class AkunAnggotaSession {
  const AkunAnggotaSession({
    required this.id,
    required this.namaLengkap,
    required this.nip,
    required this.role,
    required this.poskoAsal,
    required this.token,
  });

  final String id;
  final String namaLengkap;
  final String nip;
  final String role; // 'ANGGOTA' | 'KETUA_TIM'
  final String poskoAsal;
  final String token;

  bool get isKetuaTim => role.toUpperCase() == 'KETUA_TIM';

  Map<String, String> authHeaders() => {
        'Content-Type': 'application/json',
        'x-damkar-role': role.toUpperCase(),
        'Authorization': 'Bearer $token',
      };

  factory AkunAnggotaSession.fromLoginResponse(Map<String, dynamic> json) {
    final data = (json['data'] as Map<String, dynamic>?) ?? json;
    final akun = (data['akun'] as Map<String, dynamic>?) ?? data;
    return AkunAnggotaSession(
      id: (akun['id'] ?? '').toString(),
      namaLengkap: (akun['namaLengkap'] ?? '').toString(),
      nip: (akun['nip'] ?? '').toString(),
      role: (akun['role'] ?? 'ANGGOTA').toString().toUpperCase(),
      poskoAsal: (akun['poskoAsal'] ?? 'Posko Induk Balai Karimun').toString(),
      token: (data['token'] ?? '').toString(),
    );
  }
}
