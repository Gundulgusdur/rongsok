import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Penarikan" };

export default function PenarikanPage() {
  return (
    <ModuleStub
      title="Penarikan Saldo Tabungan"
      phase={1}
      description="Verifikasi kecukupan saldo, status Diajukan → Diproses → Selesai/Ditolak, unggah bukti transfer/kwitansi, dan jurnal debit ledger."
    />
  );
}