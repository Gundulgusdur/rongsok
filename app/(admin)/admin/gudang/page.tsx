import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Gudang" };

export default function GudangPage() {
  return (
    <ModuleStub
      title="Inventori & Gudang Multi-Tahap"
      phase={2}
      description="4 gudang logis (WH-RAW, WH-SORT, WH-FG, WH-SUP), mutasi append-only, stock opname dengan otorisasi, dan peringatan stok minimum."
    />
  );
}