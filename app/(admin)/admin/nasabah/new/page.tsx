import { requireAdmin } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { NasabahForm } from "../nasabah-form";

export const metadata = { title: "Daftar Nasabah" };

export default async function NewNasabahPage() {
  await requireAdmin("nasabah");
  return (
    <div>
      <PageHeader
        title="Daftarkan Nasabah"
        description="Nomor WhatsApp menjadi login portal; nomor rekening tabungan unik per nasabah."
      />
      <Card>
        <NasabahForm />
      </Card>
    </div>
  );
}

