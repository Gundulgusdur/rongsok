import { notFound } from "next/navigation";
import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { isUuid } from "@/lib/uuid";
import { listRoles } from "@/lib/roles";
import { formatDateWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Field } from "@/components/ui";
import { AkunEditForm } from "../edit-form";
import { AkunDangerZone } from "../danger-zone";

export const metadata = { title: "Detail Akun" };

const STATUS_LABEL: Record<string, { text: string; tone: "green" | "amber" | "red" }> = {
  ACTIVE: { text: "Aktif", tone: "green" },
  PENDING: { text: "Menunggu", tone: "amber" },
  INACTIVE: { text: "Nonaktif", tone: "red" },
};

export default async function AkunDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireAdmin("akun");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [user, roles] = await Promise.all([
    db.orm.public.User
      .where((u) => u.id.eq(id))
      .include("branch")
      .first(),
    listRoles(),
  ]);
  if (!user || user.deletedAt) notFound();

  const branches = await db.orm.public.Branch
    .where((b) => b.deletedAt.isNull())
    .orderBy((b) => b.name.asc())
    .all();

  const roleMap = new Map(roles.map((r) => [r.name, r]));
  const role = roleMap.get(user.role);
  const isPortal = role?.area === "PORTAL";

  const profile = isPortal
    ? await db.orm.public.NasabahProfile.where((p) => p.userId.eq(user.id)).first()
    : null;

  const statusInfo = STATUS_LABEL[user.status] ?? { text: user.status, tone: "red" as const };
  const isSelf = user.id === admin.id;

  return (
    <div className="space-y-6">
      <PageHeader
        title={user.name}
        description={`Detail akun ${role?.label ?? user.role} · dibuat ${formatDateWIB(user.createdAt)}`}
        action={
          <div className="flex gap-2">
            <Link href="/admin/akun">
              <button
                type="button"
                className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 transition hover:bg-neutral-50"
              >
                ← Kembali
              </button>
            </Link>
          </div>
        }
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone={isPortal ? "green" : "blue"}>{role?.label ?? user.role}</Badge>
          <Badge tone={statusInfo.tone}>{statusInfo.text}</Badge>
          {user.branch ? <Badge tone="neutral">{user.branch.name}</Badge> : null}
          {isSelf ? <Badge tone="amber">Akun kamu</Badge> : null}
        </div>
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <Field label="Nomor WhatsApp">
            <p>{user.phone}</p>
          </Field>
          <Field label="Email">
            <p>{user.email ?? "—"}</p>
          </Field>
          <Field label="No. Rekening">
            <p>{profile?.accountNo ?? "—"}</p>
          </Field>
          <Field label="Terdaftar">
            <p>{formatDateWIB(user.createdAt)}</p>
          </Field>
          <Field label="Saldo Tabungan">
            <p>{profile ? `Rp ${Number(profile.balance).toLocaleString("id-ID")}` : "—"}</p>
          </Field>
          <Field label="ID Akun">
            <p className="truncate text-xs text-neutral-400">{user.id}</p>
          </Field>
        </dl>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Edit Data & Role</h2>
        <AkunEditForm
          akun={{
            id: user.id,
            name: user.name,
            phone: user.phone,
            email: user.email,
            role: user.role,
            branchId: user.branchId,
          }}
          branches={branches.map((b) => ({ id: b.id, name: b.name }))}
          roles={roles.map((r) => ({ name: r.name, label: r.label, area: r.area }))}
          isSelf={isSelf}
        />
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Kata Sandi & Nonaktifasi</h2>
        <AkunDangerZone userId={user.id} isSelf={isSelf} targetName={user.name} />
      </Card>
    </div>
  );
}
