import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { getWarehouseOverview, WAREHOUSES } from "@/lib/services/inventory";
import { formatKg } from "@/lib/format";
import { PageHeader, Card, Badge, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Gudang" };

const WH_DESC: Record<string, string> = {
  [WAREHOUSES.RAW]: "Bahan baku masuk / belum disortir",
  [WAREHOUSES.SORT]: "Bahan baku terpilah (jenis & warna)",
  [WAREHOUSES.FG]: "Barang jadi â€” cacahan (flakes) siap kirim",
  [WAREHOUSES.SUP]: "Bahan habis pakai & suku cadang",
};

export default async function GudangPage({
  searchParams,
}: {
  searchParams: Promise<{ opname?: string }>;
}) {
  await requireAdmin("gudang");
  const { opname } = await searchParams;
  const { perWarehouse, lowStock } = await getWarehouseOverview();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventori & Gudang"
        description="4 gudang logis: WH-RAW â†’ WH-SORT â†’ WH-FG, plus WH-SUP (bahan habis pakai & suku cadang)."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/gudang/stok"><SecondaryButton>ðŸ“‹ Daftar Stok</SecondaryButton></Link>
            <Link href="/admin/gudang/masuk"><SecondaryButton>ðŸ“¥ Pemasukan</SecondaryButton></Link>
            <Link href="/admin/gudang/sortasi"><SecondaryButton>ðŸ”€ Sortasi</SecondaryButton></Link>
            <Link href="/admin/gudang/kemasan"><SecondaryButton>ðŸ“¦ Kemasan Lot</SecondaryButton></Link>
            <Link href="/admin/gudang/opname"><SecondaryButton>ðŸ§® Opname</SecondaryButton></Link>
          </div>
        }
      />

      {opname ? (
        <div className="rounded-xl border-2 border-ink bg-blue-100 px-4 py-3 text-sm font-medium text-ink shadow-sm">
          Opname <strong>{opname}</strong> tersimpan â€” selisih dicatat sebagai penyesuaian (ADJUSTMENT).
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {perWarehouse.map((w) => (
          <Card key={w.code}>
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs font-semibold text-neutral-500">{w.code}</p>
              <Badge tone={w.code === WAREHOUSES.FG ? "blue" : "neutral"}>
                {w.itemCount} item
              </Badge>
            </div>
            <p className="mt-1 text-sm font-medium">{w.name}</p>
            <p className="mt-0.5 text-[11px] text-neutral-400">{WH_DESC[w.code]}</p>
            <p className="mt-2 text-2xl font-semibold">{formatKg(w.totalKg)}</p>
          </Card>
        ))}
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold">
          Peringatan Stok Minimum (WH-SUP) {lowStock.length > 0 ? `â€” ${lowStock.length}` : ""}
        </h2>
        {lowStock.length === 0 ? (
          <Card>
            <p className="text-sm text-neutral-400">Semua stok bahan aman. ðŸ‘</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {lowStock.map((l) => (
              <div key={l.id} className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm">
                <p className="font-medium text-amber-900">{l.name}</p>
                <p className="text-xs text-amber-700">
                  Stok {l.quantity} {l.unit} â€” minimum {l.minStock} {l.unit}.{" "}
                  <Link href="/admin/gudang/masuk" className="underline">
                    Tambah stok â†’
                  </Link>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

