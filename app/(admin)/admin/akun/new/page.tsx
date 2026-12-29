import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { listRoles } from "@/lib/roles";
import { PageHeader, Card } from "@/components/ui";
import { AkunForm } from "../akun-form";

export const metadata = { title: "Buat Akun" };

export default async function NewAkunPage() {
  await requireAdmin("akun");
  const [branches, roles] = await Promise.all([
    db.orm.public.Branch
      .where((b) => b.deletedAt.isNull())
      .orderBy((b) => b.name.asc())
      .all(),
    listRoles(),
  ]);

  return (
    <div>
      <PageHeader
        title="Buat Akun Baru"
        description="Pilih role: area Portal otomatis mendapat no. rekening tabungan; area Admin mendapat akses panel."
      />
      <Card>
        <AkunForm
          branches={branches.map((b) => ({ id: b.id, name: b.name }))}
          roles={roles.map((r) => ({ name: r.name, label: r.label, area: r.area }))}
        />
      </Card>
    </div>
  );
}

