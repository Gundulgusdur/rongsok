/**
 * Kamus istilah (sumber tunggal): istilah ERP/akunting BAKU + terjemahan awam.
 * Dipakai oleh TermHint (inline) dan halaman Bantuan & Glosarium.
 */
export type GlossaryEntry = { title: string; body: string; group: string };

export const GLOSSARY_GROUPS = [
  { key: "keuangan", label: "Keuangan & Akunting" },
  { key: "transaksi", label: "Transaksi Harian" },
  { key: "produksi", label: "Produksi & Gudang" },
  { key: "penjualan", label: "Penjualan & Offtaker" },
  { key: "data", label: "Data, Akses & Organisasi" },
] as const;

export const GLOSSARY: Record<string, GlossaryEntry> = {
  // ---------- Keuangan & Akunting ----------
  jurnal: {
    title: "Jurnal / Ledger (Buku Besar)",
    body: "Catatan resmi semua pergerakan uang & berat. Hanya MENAMBAH baris — tidak pernah diedit atau dihapus. Salah catat? Dibuat baris pembalik (reversal), jejak lama tetap terbaca.",
    group: "keuangan",
  },
  debitKredit: {
    title: "Debit & Kredit",
    body: "Arah jurnal: KREDIT = saldo bertambah (contoh: setoran masuk). DEBIT = saldo berkurang (contoh: pencairan ditarik). Lihat kedua sisi supaya tidak dobel hitung.",
    group: "keuangan",
  },
  saldo: {
    title: "Saldo",
    body: "Hasiljumlah seluruh jurnal si A — bukan angka yang diketik manual. Kalau saldo terasa salah, periksa jurnalnya, bukan saldonya.",
    group: "keuangan",
  },
  reversal: {
    title: "Reversal (Jurnal Pembalik)",
    body: "Cara mengoreksi struk/jurnal salah: struk lama dibalik dengan baris berlawanan (+/−), lalu struk baru dibuat. Struk lama TIDAK dihapus, jadi riwayat tetap utuh.",
    group: "keuangan",
  },
  snapshotHarga: {
    title: "Snapshot Harga",
    body: "Harga yang dipakai saat transaksi dikunci di struk. Kalau harga besok berubah, struk kemarin tetap memakai harga lama — rekap historis tidak ikut berubah.",
    group: "keuangan",
  },
  kasOperasional: {
    title: "Kas Operasional",
    body: "Uang perusahaan untuk kebutuhan operasi (bayar upah, solar, sparepart, kargo). Tidak termasuk uang nasabah.",
    group: "keuangan",
  },
  danaTitipan: {
    title: "Dana Titipan Nasabah",
    body: "Uang milik nasabah yang masih berupa saldo tabungan (belum ditarik). Wajib \"dibayarkan\" dulu bila kas dipakai — makanya ada istilah kas bebas.",
    group: "keuangan",
  },
  kasBebas: {
    title: "Kas Bebas Operasional",
    body: "Kas perusahaan DIKURANG dana titipan nasabah = uang yang benar-benar boleh dipakai operasi. Angka negatif = kas tergerus titipan.",
    group: "keuangan",
  },
  pengeluaran: {
    title: "Pengeluaran Kas",
    body: "Biaya operasional tercatat per jenis: consumable (bahan kimia), energi, upah, kargo, sparepart, lain-lain. Memengaruhi kas bebas.",
    group: "keuangan",
  },
  auditTrail: {
    title: "Audit Trail",
    body: "Jejak otomatis: siapa mengubah apa, nilai sebelum & sesudah. Append-only — tidak bisa diedit, jadi selalu bisa dipercaya saat audit.",
    group: "keuangan",
  },
  // ---------- Transaksi Harian ----------
  setoran: {
    title: "Setoran",
    body: "Nasabah menyetor plastik; petugas menimbang per jenis & warna. Satu struk boleh berisi banyak item. Saldo nasabah otomatis bertambah (kredit).",
    group: "transaksi",
  },
  struk: {
    title: "Struk Setoran",
    body: "Bukti transaksi setoran berisi daftar item, berat, harga snapshot, subtotal, dan total. Bisa dicetak & dikirim sebagai notifikasi.",
    group: "transaksi",
  },
  penjemputan: {
    title: "Penjemputan (Pickup)",
    body: "Nasabah minta sampah diambil ke rumah. Alur: diajukan → dijadwalkan → selesai. Bisa ditautkan ke struk setoran hasil jemput (channel PICKUP).",
    group: "transaksi",
  },
  penarikan: {
    title: "Penarikan Saldo",
    body: "Nasabah mencairkan saldo: DIAJUKAN → DIPROSES → SELESAI (debit + bukti transfer) atau DITOLAK. Saldo tidak boleh jadi minus.",
    group: "transaksi",
  },
  channel: {
    title: "Channel Setoran",
    body: "Asal sampah: DROP_OFF (nasabah antar sendiri) atau PICKUP (admin jemput). Dipakaianalyse kebiasaan & biaya logistik.",
    group: "transaksi",
  },
  // ---------- Produksi & Gudang ----------
  rendemen: {
    title: "Rendemen / Yield",
    body: "Persentase berat jadi dari berat masuk pada produksi: output ÷ input × 100%. Menunjukkan efisiensi mesin & operator.",
    group: "produksi",
  },
  opname: {
    title: "Stock Opname",
    body: "Menghitung fisik stok lalu dicocokkan dengan catatan sistem. Selisih dicatat sebagai penyesuaian (movement) — bukan diem-diem edit stok.",
    group: "produksi",
  },
  sortasi: {
    title: "Sortasi",
    body: "Memilah bahan mentah (WH-RAW) menjadi terpilah per jenis & warna (WH-SORT) + residu (non-plastik). Hasil sortasi = bahan baku produksi.",
    group: "produksi",
  },
  whCodes: {
    title: "Kode Gudang (WH-*)",
    body: "WH-RAW = bahan mentah belum disortir; WH-SORT = sudah terpilah; WH-FG = barang jadi (flakes siap kirim); WH-SUP = suplai/suku cadang.",
    group: "produksi",
  },
  lotKarung: {
    title: "Lot Karung",
    body: "Stok barang jadi dikemas per nomor lot (per batch produksi) supaya bisa dilacak asal-usulnya saat dikirim ke offtaker.",
    group: "produksi",
  },
  noMix: {
    title: "No-Mix Batch",
    body: "Aturan produksi: satu batch hanya boleh satu jenis & satu warna plastik. Menjaga kemurnian hasil cacahan (rendemen & kualitas terukur).",
    group: "produksi",
  },
  // ---------- Penjualan & Offtaker ----------
  suratJalan: {
    title: "Surat Jalan (SJ)",
    body: "Dokumen pengiriman lot karung ke offtaker: isi muatan, kapasitas truk, biaya kargo. Dasar rekonsiliasi saat barang sampai.",
    group: "penjualan",
  },
  rekonsiliasi: {
    title: "Rekonsiliasi",
    body: "Mencocokkan berat kirim vs berat terima offtaker + potongan QC (kadar air/kotoritas). Selisih dicatat — baru boleh terbit faktur.",
    group: "penjualan",
  },
  faktur: {
    title: "Faktur (INV)",
    body: "Tagihan penjualan setelah rekonsiliasi. Status: DRAFT → SENT → PAID. Pembayaran masuk ke kas operasional.",
    group: "penjualan",
  },
  offtaker: {
    title: "Offtaker",
    body: "Pembeli hasil daur ulang (mis. pabrik plastik). Punya spesifikasi QC & zona jemput gratis. Ketergantungan ke 1-2 offtaker = risiko ekspansi.",
    group: "penjualan",
  },
  // ---------- Data, Akses & Organisasi ----------
  roleIzin: {
    title: "Role & Izin per Menu",
    body: "Role = kelompok akun + daftar menu yang boleh diakses (dinamis, dibuat di Role & Akses). Izin menentukan sidebar & halaman yang terlihat.",
    group: "data",
  },
  softDelete: {
    title: "Soft Delete",
    body: "\"Dihapus\" tapi tetap tersimpan (deletedAt terisi): riwayat transaksi yang references tetap aman, dan bisa dipulihkan.",
    group: "data",
  },
  appendOnly: {
    title: "Append-Only",
    body: "Catatan jurnal, movement stok, dan audit hanya MENAMBAH baris — tidak menimpa. Kunci kebenaran historis ERP.",
    group: "data",
  },
  cabang: {
    title: "Cabang (Branch)",
    body: "Setiap transaksi mencatat cabangnya, sehingga laporan & analitik bisa dipecah per lokasi — dasar keputusan ekspansi cabang baru.",
    group: "data",
  },
  co2e: {
    title: "Estimasi CO₂e Dicegah",
    body: "Perkiraan emisi CO₂ yang dicegah karena plastik didaur ulang (±1.5 kg CO₂e per kg plastik). Angka dampak lingkungan untuk nasabah & laporan ESG.",
    group: "data",
  },
  margin: {
    title: "Margin per kg",
    body: "Selisih nilai jual hasil daur vs biaya per kg. Tolok ukur sehat: ≥ Rp1.000/kg. Turun terus = biaya naik atau harga jual jatuh.",
    group: "keuangan",
  },
  kecamatan: {
    title: "Kecamatan",
    body: "Area domisili nasabah (terstruktur). Dipetakan di Analitik → Ekspansi: kepadatan nasabah & kg per kecamatan menentukan lokasi cabang/jemput berikutnya.",
    group: "data",
  },
};
