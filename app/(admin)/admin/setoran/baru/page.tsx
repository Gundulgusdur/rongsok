import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { roleNamesByArea } from "@/lib/roles";
import { listCatalog } from "@/lib/services/pricing";
import { PageHeader } from "@/components/ui";
import { SetoranForm } from "./setoran-form";

export const metadata = { title: "Setoran Baru" };

export default async function NewSetoranPage() {
  await requireAdmin("setoran");

  const portalRoleNames = await roleNamesByArea("PORTAL");
  const [users, catalog] = await Promise.all([
    db.orm.public.User
      .where((u) => and(u.role.in(portalRoleNames), u.status.eq("ACTIVE"), u.deletedAt.isNull()))
      .include("profile")
      .orderBy((u) => u.name.asc())
      .all(),
    listCatalog({ stage: "SORTED", onlyActive: true }),
  ]);

  if (users.length === 0) {
    return (
      <div>
        <PageHeader title="Setoran Baru" />
        <p className="text-sm text-neutral-500">
          Belum ada nasabah aktif. Daftarkan nasabah dulu di menu <strong>Nasabah</strong>.
        </p>
      </div>
    );
  }

  const nasabahas = users
    .filter((u) => u.profile)
    .map((u) => ({ id: u.id, name: u.name, accountNo: u.profile!.accountNo }));

  const categories = catalog.map((c) => ({
    id: c.id,
    name: c.name,
    buyPricePerKg: c.buyPricePerKg,
  }));

  return (
    <div>
      <PageHeader
        title="Setoran Baru"
        description="Timbang & catat beberapa item plastik sekaligus — saldo nasabah otomatis bertambah."
      />
      <SetoranForm nasabahas={nasabahas} categories={categories} />
    </div>
  );
}