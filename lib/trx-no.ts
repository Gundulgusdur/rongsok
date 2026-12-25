import "server-only";
import { db } from "@/prisma/db";
import { dateKeyWIB } from "@/lib/format";

/**
 * Generator nomor transaksi otomatis, contoh: STN-20261225-0001.
 * Atomik per prefix+tanggal: baris sequence dikunci (FOR UPDATE) dalam transaksi.
 */
export async function nextTrxNo(prefix: string, trxDate: Date = new Date()): Promise<string> {
  const dateKey = dateKeyWIB(trxDate).replaceAll("-", "");
  return db.transaction(async (tx) => {
    const existing = await tx.orm.public.TrxSequence
      .where({ prefix, dateKey })
      .forUpdate()
      .first();

    if (!existing) {
      await tx.orm.public.TrxSequence.create({ prefix, dateKey, lastNo: 1 });
      return `${prefix}-${dateKey}-0001`;
    }

    const nextNo = existing.lastNo + 1;
    await tx.orm.public.TrxSequence
      .where({ id: existing.id })
      .updateFirst({ lastNo: nextNo });
    return `${prefix}-${dateKey}-${String(nextNo).padStart(4, "0")}`;
  });
}