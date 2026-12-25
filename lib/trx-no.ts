import "server-only";
import { db } from "@/prisma/db";
import { dateKeyWIB } from "@/lib/format";

type DbClient = typeof db;
type TxClient = Parameters<Parameters<DbClient["transaction"]>[0]>[0];

/**
 * Generator nomor transaksi otomatis, contoh: STN-20261225-0001.
 * Atomik per prefix+tanggal: baris sequence dikunci (FOR UPDATE) dalam transaksi.
 */
async function run(c: DbClient | TxClient, prefix: string, dateKey: string): Promise<string> {
  const existing = await c.orm.public.TrxSequence
    .where({ prefix, dateKey })
    .forUpdate()
    .first();

  if (!existing) {
    await c.orm.public.TrxSequence.create({ prefix, dateKey, lastNo: 1 });
    return `${prefix}-${dateKey}-0001`;
  }

  const nextNo = existing.lastNo + 1;
  await c.orm.public.TrxSequence
    .where({ id: existing.id })
    .updateFirst({ lastNo: nextNo });
  return `${prefix}-${dateKey}-${String(nextNo).padStart(4, "0")}`;
}

/** Versi mandiri (membuka transaction sendiri). */
export async function nextTrxNo(prefix: string, trxDate: Date = new Date()): Promise<string> {
  const dateKey = dateKeyWIB(trxDate).replaceAll("-", "");
  return db.transaction((tx) => run(tx, prefix, dateKey));
}

/** Versi untuk dipakai di dalam transaction yang sudah berjalan. */
export async function nextTrxNoInTx(
  tx: TxClient,
  prefix: string,
  trxDate: Date = new Date(),
): Promise<string> {
  const dateKey = dateKeyWIB(trxDate).replaceAll("-", "");
  return run(tx, prefix, dateKey);
}