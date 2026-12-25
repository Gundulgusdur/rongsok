import "server-only";
import { db } from "@/prisma/db";

type DbClient = typeof db;
type TxClient = Parameters<Parameters<DbClient["transaction"]>[0]>[0];

type AuditInput = {
  userId?: string | null;
  action: string;
  tableName: string;
  recordId?: string | null;
  oldValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
};

/**
 * Audit trail wajib (PRD NFR): siapa, kapan, nilai sebelum/sesudah.
 * Bisa memakai client transaksi yang sedang berjalan (tx) atau db global.
 */
export async function recordAudit(
  input: AuditInput,
  client: DbClient | TxClient = db,
) {
  await client.orm.public.AuditLog.create({
    userId: input.userId ?? null,
    action: input.action,
    tableName: input.tableName,
    recordId: input.recordId ?? null,
    oldValue: (input.oldValue ?? null) as never,
    newValue: (input.newValue ?? null) as never,
  });
}