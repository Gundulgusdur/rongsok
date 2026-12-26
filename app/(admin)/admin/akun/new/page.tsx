import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader, Card } from "@/components/ui";
import { AkunForm } from "../akun-form";

export const metadata = { title: "Buat Akun" };

export default async function NewAkunPage() {
  await requireAdmin();
  const branches = await db.orm.public.Branch
    .where((b) => b.deletedAt.isNull())
    .orderBy((b) => b.name.asc())
    .all();

  return (
    <div>
      <PageHeader
        title="Buat Akun Baru"
        description="Admin mendapat akses panel; Nasabah mendapat akses portal penabung + no. rekening otomatis."
      />
      <Card>
        <AkunForm branches={branches.map((b) => ({ id: b.id, name: b.name }))} />
      </Card>
    </div>
  );
}
