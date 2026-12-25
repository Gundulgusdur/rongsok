import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Audit Log" };

export default function AuditLogPage() {
  return (
    <ModuleStub
      title="Audit Log Sistem"
      phase={2}
      description="Jejak siapa-mengubah-apa: perubahan harga, koreksi transaksi, stock opname, dan persetujuan penarikan — dengan nilai sebelum/sesudah."
    />
  );
}