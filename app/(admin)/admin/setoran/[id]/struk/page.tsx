import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PrintButton } from "./print-button";

export const metadata = { title: "Struk" };

export default async function StrukPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("setoran");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const deposit = await db.orm.public.DepositTransaction.where({ id }).first();
  if (!deposit) notFound();

  const [items, profile, ledger, officer] = await Promise.all([
    db.orm.public.DepositItem.where({ transactionId: id }).all(),
    db.orm.public.NasabahProfile.where({ userId: deposit.nasabahId }).include("user").first(),
    db.orm.public.WalletLedger
      .where((l) => and(l.refType.eq("DEPOSIT"), l.refId.eq(id), l.type.eq("CREDIT")))
      .first(),
    deposit.createdById
      ? db.orm.public.User.where({ id: deposit.createdById }).first()
      : Promise.resolve(null),
  ]);

  const catIds = [...new Set(items.map((i) => i.categoryId))];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catMap = new Map(cats.map((c) => [c.id, c.name]));

  return (
    <div className="min-h-screen bg-neutral-100 py-8 print:bg-white print:py-0">
      <div className="mx-auto w-full max-w-[320px] rounded-xl bg-white p-5 font-mono text-[13px] leading-relaxed text-neutral-800 shadow print:w-full print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <div className="text-center">
          <p className="font-display text-base font-extrabold tracking-tight">BANK SAMPAH</p>
          <p className="text-[11px]">PT. Majestic Buana Group</p>
          <p className="text-[11px]">Daur Ulang Plastik — Jakarta / Bekasi</p>
        </div>

        <p className="my-2 border-t border-dashed border-neutral-400" />

        <div className="space-y-0.5 text-[12px]">
          <p className="flex justify-between"><span>No. Struk</span><span className="font-bold">{deposit.trxNo}</span></p>
          <p className="flex justify-between"><span>Tanggal</span><span>{formatDateTimeWIB(deposit.trxDate)} WIB</span></p>
          {officer ? <p className="flex justify-between"><span>Petugas</span><span>{officer.name}</span></p> : null}
          <p className="flex justify-between"><span>Nasabah</span><span>{profile?.user.name ?? "—"}</span></p>
          <p className="flex justify-between"><span>Rek.</span><span>{profile?.accountNo ?? "—"}</span></p>
        </div>

        <p className="my-2 border-t border-dashed border-neutral-400" />

        <div className="space-y-2">
          {items.map((i) => (
            <div key={i.id} className="text-[12px]">
              <p className="font-semibold">{catMap.get(i.categoryId) ?? "?"}</p>
              <p className="flex justify-between">
                <span>
                  {formatKg(Number(i.weightKg))} × {formatIDR(Number(i.unitPrice))}
                  {Number(i.discountPct) > 0 ? ` (potong ${Number(i.discountPct)}%)` : ""}
                </span>
                <span>{formatIDR(Number(i.subtotal))}</span>
              </p>
              {i.conditionNote ? <p className="text-[10px] text-neutral-500">→ {i.conditionNote}</p> : null}
            </div>
          ))}
        </div>

        <p className="my-2 border-t border-dashed border-neutral-400" />

        <div className="space-y-0.5 text-[12px]">
          <p className="flex justify-between font-bold">
            <span>TOTAL {formatKg(Number(deposit.totalWeightKg))}</span>
            <span>{formatIDR(Number(deposit.totalAmount))}</span>
          </p>
          {ledger ? (
            <p className="flex justify-between text-[11px]">
              <span>Saldo setelah setoran</span>
              <span>{formatIDR(Number(ledger.balanceAfter))}</span>
            </p>
          ) : null}
        </div>

        {deposit.reversalReason || deposit.deletedAt ? (
          <p className="mt-2 border border-dashed border-amber-400 px-2 py-1 text-center text-[10px] text-amber-700">
            {deposit.deletedAt ? "STRUK INI DIBATALKAN (DIKOREKSI)" : "TRANSAKSI KOREKSI"}
            {deposit.reversalReason ? ` — ${deposit.reversalReason}` : ""}
          </p>
        ) : null}

        <p className="mt-3 text-center text-[11px]">Terima kasih 🙏</p>
      </div>

      <div className="mt-4 flex flex-wrap justify-center gap-2 print:hidden">
        <PrintButton />
        <Link
          href={`/admin/setoran/${deposit.id}`}
          className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-50"
        >
          ← Detail
        </Link>
        <Link
          href="/admin/setoran"
          className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-50"
        >
          Daftar Setoran
        </Link>
      </div>
    </div>
  );
}