import { requireNasabah } from "@/lib/dal";
import { listCatalog } from "@/lib/services/pricing";
import { formatIDR } from "@/lib/format";
import { PageHeader, Card, Table, Th, Td, EmptyRow } from "@/components/ui";

export const metadata = { title: "Harga" };

const GUIDE = [
  {
    title: "PET — botol air minum kemasan",
    items: "Lepas tutup & label, bilas, biarkan kering. Pisahkan warna: bening, biru muda, hijau.",
  },
  {
    title: "PP — gelas plastik minuman kemasan",
    items: "Pisahkan gelas bening vs gelas berwarna/bersablon.",
  },
  {
    title: "LD — bekas botol infus & tutup galon air minum",
    items: "Bilas secukupnya; tutup galon included.",
  },
  {
    title: "HDPE — botol oli, sampo, lotion, bedak",
    items: "Kuras isi, bilas; tutup dilepas.",
  },
  {
    title: "Residu / non-plastik",
    items: "Sampah tercampur atau bukan plastik — dicatat terpisah agar stok tetap seimbang.",
  },
];

export default async function PortalHargaPage() {
  const { profile } = await requireNasabah("harga");
  const catalog = await listCatalog({ stage: "SORTED", onlyActive: true });
  void profile;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Harga Hari Ini"
        description="Harga beli per kg yang berlaku saat ini — bawa sampahnya sudah terpilah ya!"
      />

      <Card>
        <Table>
          <thead>
            <tr><Th>Jenis & Warna</Th><Th>Harga Beli / kg</Th></tr>
          </thead>
          <tbody>
            {catalog.map((c) => (
              <tr key={c.id}>
                <Td className="font-medium">{c.name}</Td>
                <Td>
                  {c.buyPricePerKg ? (
                    <strong className="text-emerald-700">{formatIDR(Number(c.buyPricePerKg))}</strong>
                  ) : (
                    <span className="text-neutral-400">belum ada harga</span>
                  )}
                </Td>
              </tr>
            ))}
            {catalog.length === 0 ? <EmptyRow colSpan={2} text="Belum ada kategori aktif." /> : null}
          </tbody>
        </Table>
        <p className="mt-2 text-[11px] text-neutral-400">
          Harga dapat berubah — berlaku mulai tanggal terbaru. Potongan kondisi (kotor/label menempel)
          ditentukan petugas saat penimbangan.
        </p>
      </Card>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Panduan Pemilahan</h2>
        <div className="space-y-2">
          {GUIDE.map((g) => (
            <div key={g.title} className="rounded-2xl border border-neutral-200 bg-white p-3">
              <p className="text-sm font-semibold">{g.title}</p>
              <p className="mt-0.5 text-xs text-neutral-500">{g.items}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}