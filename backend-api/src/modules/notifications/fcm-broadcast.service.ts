// [Oultra29] Layanan Broadcast Notifikasi Darurat FCM Seluruh Personil (Termasuk Off-Duty)
import { getMessaging, type MulticastMessage } from 'firebase-admin/messaging';

export interface PersonilTarget {
  id: string;
  nama_lengkap: string;
  pos_damkar: string;
  sedang_piket: boolean;
  fcm_token: string;
}

export interface IncidentBroadcastPayload {
  laporan_id: string;
  kategori_kejadian: string;
  latitude: number;
  longitude: number;
  ringkasan: string;
  is_mock_location: boolean;
}

export interface BroadcastAckRecord {
  laporan_id: string;
  personil_id: string;
  sedang_piket_saat_notif: boolean;
  fcm_message_id: string | null;
  status_respon: "TERKIRIM" | "GAGAL_TOKEN";
  error_code?: string;
}

const FCM_BATCH_SIZE = 500;

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

export async function broadcastIncidentToAllPersonil(
  personilList: PersonilTarget[],
  incident: IncidentBroadcastPayload
): Promise<{ ackRecords: BroadcastAckRecord[]; invalidTokens: string[] }> {
  const validTargets = personilList.filter((p) => p.fcm_token && p.fcm_token.trim().length > 0);
  const batches = chunkArray(validTargets, FCM_BATCH_SIZE);
  const messaging = getMessaging();

  const ackRecords: BroadcastAckRecord[] = [];
  const invalidTokens: string[] = [];

  for (const batch of batches) {
    const message: MulticastMessage = {
      tokens: batch.map((p) => p.fcm_token),
      data: {
        type: "DAMKAR_EMERGENCY",
        laporan_id: incident.laporan_id,
        kategori: incident.kategori_kejadian,
        lat: String(incident.latitude),
        lng: String(incident.longitude),
        mock_gps: String(incident.is_mock_location),
        broadcast_scope: "ALL_PERSONIL_INCLUDING_OFF_DUTY",
      },
      android: {
        priority: "high",
        ttl: 3600 * 1000,
        notification: {
          title: `DARURAT DAMKAR KARIMUN: ${incident.kategori_kejadian}`,
          body: incident.ringkasan,
          channelId: "damkar_emergency_alarm",
          sound: "sirene_darurat",
          priority: "max",
        },
      },
    };

    const response = await messaging.sendEachForMulticast(message);
    response.responses.forEach((res, idx) => {
      const target = batch[idx];
      if (res.success) {
        ackRecords.push({
          laporan_id: incident.laporan_id,
          personil_id: target.id,
          sedang_piket_saat_notif: target.sedang_piket,
          fcm_message_id: res.messageId ?? null,
          status_respon: "TERKIRIM",
        });
      } else {
        const code = res.error?.code ?? "UNKNOWN_ERROR";
        if (code === "messaging/registration-token-not-registered" || code === "messaging/invalid-registration-token") {
          invalidTokens.push(target.fcm_token);
        }
        ackRecords.push({
          laporan_id: incident.laporan_id,
          personil_id: target.id,
          sedang_piket_saat_notif: target.sedang_piket,
          fcm_message_id: null,
          status_respon: "GAGAL_TOKEN",
          error_code: code,
        });
      }
    });
  }

  return { ackRecords, invalidTokens };
}
