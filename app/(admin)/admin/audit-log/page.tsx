import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import Link from "next/link";

export const metadata = { title: "Audit Log" };

const PAGE_SIZE = 50;

const ACTION_TONE: Record<string, "green" | "amber" | "red" | "blue" | "neutral"> = {
  CREATE: "green",
  UPDATE: "blue",
  DELETE: "red",
  APPROVE: "green",
  REVERSAL: "amber",
  OPNAME: "amber",
  PRICE_CHANGE: "blue",
};

export default async function AuditLogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireAdmin("audit-log");
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);

  const [logs, countAgg] = await Promise.all([
    db.orm.public.AuditLog
      .orderBy((a) => a.createdAt.desc())
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE)
      .all(),
    db.orm.public.AuditLog.aggregate((a) => ({ n: a.count() })),
  ]);

  const userIds = [...new Set(logs.map((l) => l.userId).filter(Boolean))] as string[];
  const users = userIds.length
    ? await db.orm.public.User.where((u) => u.id.in(userIds)).all()
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const totalPages = Math.max(1, Math.ceil(countAgg.n / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Log Sistem"
        description={`Jejak perubahan (siapa, kapan, sebelum/sesudah) â€” ${countAgg.n} entri.`}
      />

      <Table>
        <thead>
          <tr>
            <Th>Waktu (WIB)</Th><Th>Pengguna</Th><Th>Aksi</Th><Th>Tabel</Th><Th>Catatan Nilai</Th>
          </tr>
        </thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l.id}>
              <Td className="whitespace-nowrap">{formatDateTimeWIB(l.createdAt)}</Td>
              <Td>{l.userId ? userMap.get(l.userId) ?? l.userId.slice(0, 8) : "sistem"}</Td>
              <Td><Badge tone={ACTION_TONE[l.action] ?? "neutral"}>{l.action}</Badge></Td>
              <Td className="font-mono text-xs">{l.tableName}{l.recordId ? ` Â· ${l.recordId.slice(0, 8)}` : ""}</Td>
              <Td className="max-w-[420px]">
                {l.oldValue || l.newValue ? (
                  <details>
                    <summary className="cursor-pointer text-xs text-neutral-500">lihat nilai</summary>
                    <pre className="mt-1 max-h-40 overflow-auto rounded bg-neutral-50 p-2 text-[10px] text-neutral-600">
                      {l.oldValue ? `âˆ’ ${JSON.stringify(l.oldValue)}\n` : ""}
                      {l.newValue ? `+ ${JSON.stringify(l.newValue)}` : ""}
                    </pre>
                  </details>
                ) : (
                  <span className="text-xs text-neutral-400">â€”</span>
                )}
              </Td>
            </tr>
          ))}
          {logs.length === 0 ? <EmptyRow colSpan={5} text="Belum ada log." /> : null}
        </tbody>
      </Table>

      {totalPages > 1 ? (
        <div className="flex items-center gap-2 text-sm">
          {page > 1 ? (
            <Link href={`/admin/audit-log?page=${page - 1}`}>
              <SecondaryButton>â† Prev</SecondaryButton>
            </Link>
          ) : null}
          <span className="text-xs text-neutral-500">
            Halaman {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={`/admin/audit-log?page=${page + 1}`}>
              <SecondaryButton>Next â†’</SecondaryButton>
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

