import "server-only";
import { db } from "@/prisma/db";
import { nextTrxNoInTx } from "@/lib/trx-no";
import { recordAudit } from "@/lib/audit";
import { formatIDR } from "@/lib/format";
import { fmt2 } from "./deposit";
import { createAndSend } from "./notify";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Nasabah mengajukan penarikan (FR-C3). */
export async function requestWithdrawal(params: {
  nasabahUserId: string;
  amount: number | string;
  method: "CASH" | "TRANSFER";
  note?: string;
}) {
  const amount = round2(Number(params.amount));
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Nominal penarikan tidak valid.");

  return db.transaction(async (tx) => {
    const profile = await tx.orm.public.NasabahProfile
      .where({ userId: params.nasabahUserId })
      .forUpdate()
      .first();
    if (!profile) throw new Error("Profil nasabah tidak ditemukan.");
    if (amount > Number(profile.balance)) {
      throw new Error(`Saldo tidak cukup (saldo ${formatIDR(Number(profile.balance))}).`);
    }

    const trxNo = await nextTrxNoInTx(tx, "TRF");
    const req = await tx.orm.public.WithdrawalRequest.create({
      trxNo,
      nasabahId: profile.userId,
      amount: fmt2(amount),
      method: params.method,
      status: "DIAJUKAN",
      note: params.note?.trim() || null,
    });

    await recordAudit(
      {
        action: "CREATE",
        tableName: "WithdrawalRequest",
        recordId: req.id,
        newValue: { trxNo, amount: fmt2(amount), method: params.method },
      },
      tx,
    );
    return req;
  });
}

/**
 * Transisi status penarikan oleh Admin (FR-C3):
 *  DIAJUKAN → DIPROSES | DITOLAK
 *  DIPROSES → SELESAI (jurnal DEBIT + saldo turun) | DITOLAK
 */
export async function setWithdrawalStatus(params: {
  id: string;
  status: "DIPROSES" | "SELESAI" | "DITOLAK";
  adminId?: string;
  proofUrl?: string | null;
  note?: string;
  rejectNote?: string;
}) {
  return db.transaction(async (tx) => {
    const req = await tx.orm.public.WithdrawalRequest
      .where({ id: params.id })
      .first();
    if (!req) throw new Error("Pengajuan tidak ditemukan.");

    if (req.status === "SELESAI" || req.status === "DITOLAK") {
      throw new Error("Pengajuan sudah ber status akhir.");
    }
    if (req.status === "DIAJUKAN" && params.status === "SELESAI") {
      throw new Error("Proses dulu (DIAJUKAN → DIPROSES), baru selesaikan.");
    }

    const now = new Date();

    if (params.status === "SELESAI") {
      const profile = await tx.orm.public.NasabahProfile
        .where({ userId: req.nasabahId })
        .forUpdate()
        .first();
      if (!profile) throw new Error("Profil nasabah tidak ditemukan.");
      const amount = Number(req.amount);
      if (amount > Number(profile.balance)) {
        throw new Error("Saldo tidak cukup untuk menyelesaikan penarikan ini.");
      }

      const balanceAfter = round2(Number(profile.balance) - amount);
      await tx.orm.public.WalletLedger.create({
        nasabahId: req.nasabahId,
        type: "DEBIT",
        refType: "WITHDRAWAL",
        refId: req.id,
        amount: fmt2(amount),
        balanceAfter: fmt2(balanceAfter),
        createdById: params.adminId ?? null,
      });
      await tx.orm.public.NasabahProfile
        .where({ id: profile.id })
        .updateFirst({ balance: fmt2(balanceAfter) });

      await createAndSend(tx, {
        userId: req.nasabahId,
        type: "WITHDRAWAL_COMPLETED",
        title: "Penarikan selesai",
        body: `${req.trxNo} — ${formatIDR(amount)} dicairkan (${req.method === "CASH" ? "tunai" : "transfer"}).`,
        refType: "WITHDRAWAL",
        refId: req.id,
      });
    }

    if (params.status === "DITOLAK") {
      await createAndSend(tx, {
        userId: req.nasabahId,
        type: "WITHDRAWAL_REJECTED",
        title: "Penarikan ditolak",
        body: `${req.trxNo}${params.rejectNote ? ` — ${params.rejectNote}` : ""}.`,
        refType: "WITHDRAWAL",
        refId: req.id,
      });
    }

    const updated = await tx.orm.public.WithdrawalRequest
      .where({ id: req.id })
      .updateFirst({
        status: params.status,
        proofUrl: params.proofUrl ?? req.proofUrl,
        note: params.note?.trim() || req.note,
        rejectNote: params.status === "DITOLAK" ? (params.rejectNote?.trim() || req.rejectNote) : req.rejectNote,
        processedAt: params.status === "DIPROSES" ? null : now,
        approvedById: params.adminId ?? req.approvedById,
      });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: params.status === "SELESAI" ? "APPROVE" : "UPDATE",
        tableName: "WithdrawalRequest",
        recordId: req.id,
        oldValue: { status: req.status },
        newValue: { status: params.status },
      },
      tx,
    );

    return updated;
  });
}