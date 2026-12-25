import "server-only";
import { db } from "@/prisma/db";

type DbClient = typeof db;
type TxClient = Parameters<Parameters<DbClient["transaction"]>[0]>[0];

/**
 * Notifikasi (FR-A3): selalu tercatat in-app (tabel Notification);
 * bila `WA_WEBHOOK_URL` diset, ikut dikirim ke WhatsApp gateway (best-effort —
 * format JSON { to, message }; cocok untuk Fonnte/WA Cloud API proxy).
 * `userId: null` = broadcast (mis. perubahan harga).
 */
export async function createAndSend(
  client: DbClient | TxClient,
  params: {
    userId: string | null;
    type: string;
    title: string;
    body?: string | null;
    refType?: string;
    refId?: string | null;
  },
) {
  const notif = await client.orm.public.Notification.create({
    userId: params.userId,
    type: params.type,
    title: params.title,
    body: params.body ?? null,
    refType: params.refType ?? null,
    refId: params.refId ?? null,
  });

  const url = process.env.WA_WEBHOOK_URL;
  if (url && params.userId) {
    try {
      const user = await client.orm.public.User.where({ id: params.userId }).first();
      if (user?.phone) {
        await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ to: user.phone, message: `${params.title}\n${params.body ?? ""}` }),
        });
      }
    } catch {
      // best-effort: kegagalan gateway tidak memblokir alur utama
    }
  }

  return notif;
}