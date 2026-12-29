import { requireAdmin } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { RoleForm } from "../role-form";

export const metadata = { title: "Buat Role" };

export default async function NewRolePage() {
  await requireAdmin("roles");
  return (
    <div>
      <PageHeader
        title="Buat Role Baru"
        description="Tentukan area akses & menu yang boleh diakses role ini."
      />
      <Card>
        <RoleForm />
      </Card>
    </div>
  );
}

