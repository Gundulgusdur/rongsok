# Product Requirements Document (PRD): ERP Manajemen Bank Sampah & Pengolahan Limbah Plastik

**Versi Dokumen:** 1.0 (Draft Awal)  
**Tanggal:** 25 Desember 2026  
**Target Platform:** Web Responsif (Dashboard Admin) & Mobile-Web / PWA (Portal Nasabah & Input Lapangan)  
**Status:** Siap untuk Validasi Stakeholder & Estimasi Teknis  

---

## 1. Ringkasan Eksekutif & Konteks Bisnis

Berdasarkan dokumen profil usaha dan katalog kemitraan dari **PT. Majestic Buana Group (Majestic Buana Recycle Industry)**, model bisnis yang dijadikan acuan bukan sekadar Bank Sampah konvensional (simpan-pinjam sampah rumah tangga), melainkan ekosistem **Bank Sampah terintegrasi industri daur ulang/pencacahan plastik** dengan skema *offtaker* (pembelian 100% hasil produksi oleh mitra pusat sesuai standar kualitas).

Oleh karena itu, ERP yang dibangun harus menjembatani dua sisi operasional sekaligus:
1. **Sisi Hulu (Bank Sampah):** Pencatatan setoran sampah dari Nasabah (Penabung Sampah), konversi berat menjadi saldo tabungan digital, dan pengelolaan penarikan dana.
2. **Sisi Hilir (Pengolahan & Distribusi):** Penyortiran ketat berdasarkan **jenis plastik dan warna**, proses pencacahan/penggilingan dan pencucian (melibatkan mesin, listrik/diesel, *Caustic*, *Texapon*), manajemen inventori multi-tahap, kalkulasi biaya ekspedisi, pemeliharaan aset mesin, hingga penjualan ke *offtaker* dan perhitungan margin bersih.

---

## 2. Tujuan Produk & Metrik Keberhasilan (KPI)

* **Transparansi & Akurasi Transaksi Nasabah:** 100% transaksi setor dan tarik saldo tercatat digital dengan struk/riwayat *real-time* (menghilangkan selisih buku tabungan manual).
* **Akurasi Pemisahan & Harga Plastik:** Memastikan tidak ada pencampuran jenis dan warna plastik saat pencatatan stok maupun penggilingan, karena setiap kombinasi jenis dan warna memiliki harga beli dan jual yang berbeda.
* **Visibilitas Profitabilitas per Kilogram:** Admin dapat memantau keuntungan bersih aktual per kg dibandingkan tolok ukur bisnis (sebagai referensi awal pada dokumen kemitraan, estimasi margin minimal pemula adalah Rp1.000/kg dengan kapasitas 2 ton/minggu atau Rp8.000.000/bulan).
* **Kontrol Susut (Rendemen) & Biaya Operasional:** Melacak selisih berat dari bahan baku kotor (setoran nasabah) menjadi cacahan bersih (*flakes*) siap kirim, termasuk biaya ekspedisi per kg dan konsumsi bahan pencucian.
* **Kesiapan Audit & Kepatuhan Kemitraan:** Menyimpan log operasional, jadwal perawatan mesin, dan riwayat pembelian suku cadang untuk menjaga syarat garansi servis gratis selama masa kemitraan.

---

## 3. Ruang Lingkup Produk (Scope)

### Termasuk dalam MVP (Fase 1 & 2)
* Sistem autentikasi berbasis peran: **Admin (Full Akses)** dan **Nasabah (Penabung Sampah)**.
* Master data jenis plastik (PET, PP, LD, HDPE) beserta sub-kategori warna dan riwayat harga beli/jual.
* Pencatatan setor sampah, mutasi saldo, dan pengajuan/persetujuan penarikan tabungan Nasabah.
* Pencatatan operasional produksi (sortasi, pencacahan, pencucian, pengeringan) dan bahan habis pakai.
* Manajemen stok gudang multi-tahap (bahan baku kotor → hasil sortasi → cacahan siap kirim).
* Modul penjualan ke *offtaker*, kalkulasi ongkos kirim per kg, dan laporan Laba/Rugi sederhana.

### Di Luar Ruang Lingkup MVP (Fase Lanjutan)
* Integrasi perangkat keras timbangan digital otomatis (IoT / Bluetooth / Serial Port).
* Pembayaran/pencairan saldo otomatis via *Payment Gateway* (MVP cukup pencatatan transfer bank manual / tunai dengan unggah bukti).
* Aplikasi *native* iOS/Android di toko aplikasi (MVP menggunakan Web App/PWA).
* Multi-cabang / Multi-unit bank sampah dengan skema bagi hasil berjenjang (disiapkan di struktur *database*, UI menyusul).

---

## 4. Peran Pengguna & Matriks Hak Akses (RBAC)

Sesuai kebutuhan awal, sistem difokuskan pada dua tipe akun utama (**Admin Full Akses** dan **Nasabah**). Untuk mendukung pertumbuhan tim operasional di kemudian hari tanpa mengubah arsitektur, hak akses Admin dirancang modular.

| Modul / Fitur | Admin (Full Akses) | Nasabah (Penabung) |
| :--- | :--- | :--- |
| **Manajemen Akun & Role** | Buat, edit, nonaktifkan akun Nasabah & Admin, reset sandi | Edit profil dasar & ganti kata sandi sendiri |
| **Master Jenis, Warna & Harga Plastik** | Tambah/ubah kategori, warna, update harga beli & jual | Lihat daftar harga beli terkini (*read-only*) |
| **Transaksi Setor Sampah** | Input penimbangan, pilih jenis/warna, validasi, cetak struk | Lihat riwayat setoran & unduh bukti transaksi |
| **Saldo & Penarikan Dana** | Kelola kas, setujui/tolak pengajuan penarikan, unggah bukti | Lihat saldo aktif, ajukan penarikan, cek status |
| **Produksi, Sortasi & Consumables** | Buat *batch* produksi, catat susut, input *Caustic/Texapon*/BBM | Tidak ada akses |
| **Gudang & Inventori** | Kelola stok bahan baku, *flakes*, *spare part*, *stock opname* | Tidak ada akses |
| **Penjualan Offtaker & Ekspedisi** | Input PO, surat jalan, biaya angkut/kg, verifikasi QC *offtaker* | Tidak ada akses |
| **Aset Mesin & Kepatuhan Kemitraan** | Kelola data mesin, jadwal servis, log garansi & SOP | Tidak ada akses |
| **Laporan Keuangan & Analitik** | Akses penuh Laba/Rugi, arus kas, margin/kg, ekspor Excel/PDF | Ringkasan dampak lingkungan & total tabungan pribadi |
| **Audit Log Sistem** | Lihat seluruh log perubahan harga, saldo, dan penghapusan data | Tidak ada akses |

---

## 5. Alur Bisnis End-to-End

```text
[1. SETOR SAMPAH (Hulu)]
Nasabah bawa sampah / penjemputan
   → Admin timbang & input kategori awal/terpilah
   → Saldo Nasabah otomatis bertambah (Buku Tabungan Digital)

[2. SORTASI KETAT]
Bahan baku di gudang kotor
   → Dipisahkan per Jenis (PET, PP, LD, HDPE) & Warna
   → Catat berat hasil sortasi + berat residu/non-plastik

[3. PENGGILINGAN & PENCUCIAN]
Batch sortasi masuk mesin pencacah (mis. MC10/MC14/MC20)
   → Pencucian (Caustic, Texapon, air sirkulasi) & pengeringan
   → Catat hasil bersih (kg), susut/rendemen (%), konsumsi listrik/diesel

[4. PENGEMASAN & STOK JADI]
Cacahan plastik (flakes) dikemas per karung sesuai jenis & warna
   → Masuk Inventori Barang Jadi (Siap Kirim)

[5. PENJUALAN & EKSPEDISI OFFTAKER (Hilir)]
Surat Jalan & Pengiriman (Hitung biaya ekspedisi/kg atau Gratis Jemput)
   → QC & Timbangan terima dari Offtaker (100% terserap)
   → Faktur penjualan & rekonsiliasi selisih berat/kualitas

[6. KEUANGAN & PENARIKAN SALDO]
Pembayaran masuk dari Offtaker → Laporan Margin Bersih & Arus Kas
   → Pencairan pengajuan penarikan saldo Nasabah (Tunai / Transfer)
```

---

## 6. Kebutuhan Fungsional (Functional Requirements)

Skala prioritas: **P0** (Wajib ada di rilis pertama/MVP), **P1** (Penting, rilis tahap 2), **P2** (Pengembangan lanjutan).

### Modul A: Autentikasi, Pengguna & Notifikasi
* **FR-A1 (P0) – Login & Manajemen Sesi:** Login menggunakan nomor WhatsApp/email dan kata sandi; proteksi *brute-force*; opsi sesi panjang khusus perangkat tepercaya.
* **FR-A2 (P0) – Registrasi & Profil Nasabah:** Admin dapat mendaftarkan Nasabah (nomor rekening unik bank sampah, nama, NIK/opsional, nomor WA, alamat, metode pencairan default/rekening bank). Opsional pendaftaran mandiri Nasabah dengan status *Pending Approval* oleh Admin.
* **FR-A3 (P1) – Notifikasi Transaksi:** Pengiriman notifikasi otomatis (via integrasi WhatsApp gateway atau notifikasi in-app) saat setoran diverifikasi, penarikan disetujui, atau harga beli berubah.

### Modul B: Master Data Plastik & Skema Harga Dinamis
* **FR-B1 (P0) – Hierarki Jenis & Warna Plastik:** Sistem mendukung struktur dua tingkat (*Jenis → Sub-kategori/Warna*) dengan *seed data* awal mengacu pada kategori referensi:
  * **PET:** Botol air minum kemasan (bening, biru muda, hijau), botol kecap, botol saus, dll.
  * **PP:** Gelas plastik minuman kemasan (bening, warna/sablon).
  * **LD:** Bekas botol infus, bekas tutup galon air minum, dll.
  * **HDPE:** Bekas botol oli, botol sampo, botol lotion, botol bedak, dll.
  * **Non-Plastik / Residu:** Kategori penampung untuk pencatatan susut/sampah tercampur agar stok tetap seimbang.
* **FR-B2 (P0) – Harga Beli & Jual Terpisah per Varian:** Setiap kombinasi *Jenis + Warna + Kondisi* (misal: PET Bening Kotor Utuh vs. PET Bening Terkupas Bersih vs. Flakes) memiliki harga beli (ke Nasabah) dan harga jual (ke *offtaker*) masing-masing, lengkap dengan tanggal berlaku (*effective date*) agar perubahan harga tidak merusak histori transaksi lama.
* **FR-B3 (P0) – Pemisahan Wajib (*No-Mix Rule*):** Sistem menampilkan peringatan atau menolak penggabungan stok beda jenis/warna dalam satu *batch* penggilingan guna menjaga aturan pemisahan standar *offtaker*.

### Modul C: Transaksi Bank Sampah & Buku Tabungan
* **FR-C1 (P0) – Input Setoran Multi-Item:** Dalam satu kunjungan/struk, Admin dapat mencatat beberapa item plastik sekaligus (contoh: 4,5 kg PET Bening + 2,0 kg PP Gelas). Total nilai rupiah dihitung otomatis, dengan opsi potongan kondisi (misal kotor/label belum dilepas) jika diperlukan.
* **FR-C2 (P0) – Buku Besar Saldo (*Ledger-Based*):** Saldo Nasabah dihitung dari akumulasi mutasi *Debit/Kredit* yang tidak dapat diubah diam-diam (*immutable ledger*). Jika terjadi salah input, koreksi dilakukan melalui jurnal pembalik (*reversal/adjustment*) dengan alasan wajib.
* **FR-C3 (P0) – Manajemen Penarikan Saldo:** Nasabah dapat mengajukan penarikan (tunai di lokasi atau transfer bank). Admin memverifikasi kecukupan saldo, menandai status (`Diajukan` → `Diproses` → `Selesai` / `Ditolak`), dan mengunggah bukti transfer/kwitansi.
* **FR-C4 (P1) – Setoran Jemput / Penjadwalan:** Nasabah dapat mengajukan permintaan penjemputan sampah dengan estimasi berat dan lokasi; Admin menyusun jadwal penjemputan.
* **FR-C5 (P0) – Cetak & Bagikan Struk Digital:** Generator struk thermal (58mm/80mm) dan PDF/gambar untuk dibagikan langsung ke WhatsApp Nasabah.

### Modul D: Operasional Produksi & Pengolahan (Manufaktur Daur Ulang)
* **FR-D1 (P0) – Perintah Kerja Produksi (*Production Batch*):** Admin membuat *batch* pengolahan dengan memilih sumber bahan baku (harus satu jenis & satu warna), mesin yang digunakan, operator, jam mulai–selesai, dan shift kerja (standar referensi: 8 jam kerja pukul 08:00–17:00).
* **FR-D2 (P0) – Pencatatan Output, Residu & Rendemen:** Sistem otomatis menghitung persentase rendemen dan susut:
  $$\text{Rendemen (\%)} = \left(\frac{\text{Berat Cacahan Bersih Kering (kg)}}{\text{Berat Bahan Baku Masuk (kg)}}\right) \times 100\%$$
  Residu (tutup/label/kotoran/air) tercatat terpisah untuk evaluasi kualitas bahan baku.
* **FR-D3 (P1) – Pencatatan Bahan Habis Pakai (*Consumables*) & Energi:** Input pemakaian bahan kimia pencucian (*Caustic*, *Texapon*), air sirkulasi, serta konsumsi listrik (kWh) atau bahan bakar solar diesel per *batch* atau per periode guna menghitung HPP (*Cost of Goods Manufactured*) aktual per kg.
* **FR-D4 (P1) – Pemantauan Kapasitas Mesin:** Peringatan visual jika output harian suatu mesin berada jauh di bawah rentang kapasitas standar mesin tersebut (misal evaluasi efektivitas pisau tumpul atau *downtime*).

### Modul E: Inventori & Gudang Multi-Tahap
* **FR-E1 (P0) – Pemisahan 4 Gudang/Lokasi Logis:**
  1. `WH-RAW`: Bahan Baku Masuk / Belum Disortir (kg per kategori umum).
  2. `WH-SORT`: Bahan Baku Terpilah (kg per jenis & warna).
  3. `WH-FG`: Barang Jadi / Cacahan (*Flakes*) Siap Kirim (nomor karung/lot, jenis, warna, berat bersih).
  4. `WH-SUP`: Bahan Habis Pakai & Suku Cadang (*Caustic*, *Texapon*, *vanbelt*, pisau mesin, kunci, keranjang, drum pencucian).
* **FR-E2 (P0) – *Stock Opname* & Penyesuaian:** Fitur hitung fisik berkala untuk mencocokkan stok sistem dengan kondisi lapangan (terutama mengantisipasi penguapan air/susut simpan) lengkap dengan log selisih dan otorisasi Admin.
* **FR-E3 (P1) – Batas Minimum Stok (*Low Stock Alert*):** Peringatan saat stok *Caustic*, *Texapon*, *vanbelt*, atau karung pengemas menipis.

### Modul F: Penjualan Offtaker, QC & Logistik Ekspedisi
* **FR-F1 (P0) – Master Offtaker & Syarat Kriteria QC:** Menyimpan data pembeli/mitra (misal PT. Majestic Buana Group) beserta aturan spesifikasi pembelian 100%, standar kebersihan/kadar air, dan zona gratis jemput (contoh referensi: gratis ongkos angkut untuk wilayah Jakarta dan Bekasi).
* **FR-F2 (P0) – Surat Jalan & Manifest Muatan:** Pembuatan surat jalan per pengiriman dengan rincian jumlah karung dan berat bersih per jenis/warna, plus validasi kapasitas maksimal armada (contoh acuan muatan maksimal 20.000 kg).
* **FR-F3 (P0) – Kalkulator Biaya Ekspedisi per kg:** Menghitung otomatis beban angkut terhadap HPP pengiriman:
  $$\text{Biaya Ekspedisi per kg} = \frac{\text{Total Biaya Sewa Armada}}{\text{Total Muatan Bersih (kg)}}$$
  *(Contoh acuan: Rp20.000.000 ÷ 20.000 kg = Rp1.000/kg; Rp0 jika masuk zona gratis jemput)*.
* **FR-F4 (P1) – Rekonsiliasi Timbangan & QC Offtaker:** Mencatat perbandingan *Berat Kirim* vs. *Berat Terima Offtaker*, potongan *reject*/kelembaban jika ada, lalu menerbitkan faktur final agar piutang sesuai pembayaran riil.

### Modul G: Manajemen Aset Mesin, Perawatan & Kepatuhan Kemitraan
* **FR-G1 (P1) – Registrasi Aset Mesin & Investasi Awal:** Mendukung pencatatan detail aset mesin pencacah dan penggerak sesuai spesifikasi referensi (nomor seri, tanggal beli, nilai investasi/DP/pelunasan, komponen tambahan). *Seed template* spesifikasi mencakup lini MB MC20 inch (1.000–3.000 kg/8 jam; motor 20 HP 3 phase / diesel 28 PK), MB MC14 inch (300–500 kg/8 jam; motor 10 HP 3 phase / diesel 22 PK), dan MB MC10 inch Plus (50–100 kg/8 jam; motor 2 HP 1 phase).
* **FR-G2 (P1) – Log Jadwal Persiapan Awal (*Onboarding Tracker*):** Daftar periksa (*checklist*) pra-operasional selama masa persiapan 60 hari (DP mesin, pembuatan mesin 30 hari kerja, pengadaan & sortasi awal bahan baku, pelunasan, pengiriman, pemasangan & pengeringan pondasi, pembuatan bak & bangunan, hingga pelatihan 6 hari bersama trainer) beserta pengingat batas waktu agar jadwal pelatihan tidak bergeser.
* **FR-G3 (P1) – Perawatan (*Maintenance*), Suku Cadang & Garansi:** Pencatatan jam kerja mesin, jadwal asah/ganti pisau, riwayat perbaikan, tiket servis ke *vendor/offtaker*, dan pembelian *spare part* resmi—dilengkapi indikator kepatuhan syarat garansi jasa gratis (tidak ada modifikasi mesin/alur kerja & penjualan eksklusif ke mitra).

### Modul H: Keuangan, Margin & Dashboard Eksekutif
* **FR-H1 (P0) – Arus Kas & Manajemen Kewajiban Nasabah:** Memisahkan dengan tegas antara *Kas Operasional Usaha* dan *Total Kewajiban (Liabilitas) Saldo Tabungan Nasabah* agar uang tabungan Nasabah tidak terpakai tanpa disadari untuk belanja operasional.
* **FR-H2 (P0) – Laporan Laba/Rugi per Jenis & Warna Plastik:** Menghitung otomatis:
  $$\text{Margin Bersih} = \text{Pendapatan Offtaker} - (\text{Bahan Baku} + \text{Consumables \& Energi} + \text{Tenaga Kerja} + \text{Ekspedisi})$$
* **FR-H3 (P0) – Dashboard Admin Real-Time:** Menampilkan kartu ringkasan dan grafik:
  * Total berat sampah terkumpul (harian/mingguan/bulanan) berdasarkan jenis & warna.
  * Target vs. realisasi produksi (misal target pemula 2.000 kg/minggu).
  * Stok siap kirim (*flakes*) per kategori guna merencanakan jadwal pengiriman efisien.
  * Total kewajiban saldo Nasabah belum ditarik vs. saldo kas tersedia.
  * Rata-rata rendemen produksi & keuntungan bersih per kg.
* **FR-H4 (P1) – Ekspor Laporan:** Unduh data transaksi, mutasi tabungan, inventori, dan Laba/Rugi ke format `.xlsx` (Excel) dan `.pdf` untuk pelaporan internal atau pemerintah/mitra CSR.

### Modul I: Portal / Aplikasi Nasabah (Self-Service)
* **FR-I1 (P0) – Ringkasan Saldo & Tabungan:** Menampilkan saldo aktif, total berat sampah yang pernah disetor (kg), dan nilai rupiah kumulatif.
* **FR-I2 (P0) – Riwayat Setoran & Penarikan:** Daftar kronologis transaksi dengan filter tanggal, lengkap dengan rincian jenis/warna, berat, harga satuan saat transaksi, dan status penarikan.
* **FR-I3 (P0) – Katalog Harga Beli Hari Ini & Panduan Pemilahan:** Daftar harga per jenis dan warna yang aktif saat ini beserta panduan visual singkat (misal: botol PET tanpa tutup/label, pisahkan gelas PP, dll.) agar sampah yang dibawa Nasabah sudah terpilah dengan baik.
* **FR-I4 (P2) – Dampak Lingkungan & Gamifikasi:** Estimasi pengurangan limbah plastik (kg) dan papan peringkat/poin reward opsional untuk mendorong partisipasi sekolah/komunitas.

---

## 7. Kebutuhan Non-Fungsional (NFR)

* **Keamanan & Integritas Data:**
  * Kata sandi di-hash (bcrypt/Argon2); wajib HTTPS/TLS dan autentikasi berbasis token (JWT/session aman).
  * **Audit Trail Wajib:** Karena Admin memiliki *Full Akses*, setiap perubahan harga, koreksi/penghapusan transaksi, *stock opname*, dan persetujuan penarikan dana wajib tercatat siapa penggunanya, stempel waktu, nilai sebelum, dan nilai sesudah.
  * Fitur penghapusan data transaksi bersifat *soft-delete* / pembatalan berjurnal (bukan hapus permanen dari database).
* **Kegunaan (*Usability*) Lapangan:**
  * Antarmuka input setoran dan produksi ramah layar sentuh (tablet/HP) dengan tombol besar dan teks kontras tinggi untuk operasional area gudang/pencucian.
  * Tampilan Nasabah ringan dan mudah dipahami oleh pengguna awam sekalipun (bahasa sederhana, ikon jelas).
* **Ketahanan Koneksi (*Offline Tolerance*):** Idealnya form input penimbangan mendukung penyimpanan sementara (*local draft/queue* PWA) jika sinyal di area gudang tidak stabil, lalu sinkron otomatis saat online.
* **Performa:** Waktu muat halaman utama/dashboard < 2 detik pada koneksi 4G standar; mendukung minimal 5.000 Nasabah aktif dan 100.000+ baris mutasi transaksi tanpa degradasi kueri.
* **Backup & Pemulihan:** *Automated daily database backup* ke penyimpanan terpisah dengan retensi minimal 30 hari dan prosedur uji pemulihan berkala.

---

## 8. Ringkasan Entitas Data Inti (Persiapan ERD)

| Entitas / Tabel | Atribut Utama (Ringkas) | Keterangan |
| :--- | :--- | :--- |
| `users` | `id`, `role` (admin/nasabah), `name`, `phone`, `email`, `password_hash`, `status` | Menyimpan akun Admin & Nasabah |
| `nasabah_profiles` | `user_id`, `account_no`, `address`, `bank_name`, `bank_account_no`, `joined_at` | Data spesifik penabung sampah |
| `plastic_categories` | `id`, `polymer_code` (PET/PP/LD/HDPE/RESIDU), `color`, `stage` (raw/sorted/flakes), `name` | Master jenis, warna, dan tahap |
| `price_histories` | `id`, `category_id`, `buy_price_per_kg`, `sell_price_per_kg`, `effective_from`, `created_by` | Historis harga beli & jual |
| `deposit_transactions` & `deposit_items` | `id`, `trx_no`, `nasabah_id`, `trx_date`, `total_weight`, `total_amount`, `category_id`, `weight_kg`, `unit_price`, `subtotal` | Header & rincian setor sampah |
| `wallet_ledgers` | `id`, `nasabah_id`, `type` (credit/debit/reversal), `ref_type`, `ref_id`, `amount`, `balance_after`, `created_at` | Buku besar saldo *immutable* |
| `withdrawal_requests` | `id`, `nasabah_id`, `amount`, `method` (cash/transfer), `status`, `proof_url`, `approved_by` | Pengajuan tarik tabungan |
| `production_batches` | `id`, `batch_no`, `machine_id`, `source_category_id`, `input_weight_kg`, `output_weight_kg`, `residue_weight_kg`, `yield_pct`, `operator_name`, `started_at`, `ended_at` | Proses cacah & cuci |
| `inventory_movements` | `id`, `warehouse` (WH-RAW/SORT/FG/SUP), `category_or_item_id`, `qty`, `unit`, `ref_type`, `ref_id`, `created_at` | Mutasi stok 4 gudang |
| `offtaker_shipments` & `shipment_items` | `id`, `sj_no`, `offtaker_id`, `sent_date`, `truck_capacity_kg`, `freight_cost`, `freight_per_kg`, `sent_weight_kg`, `received_weight_kg`, `qc_deduction`, `status` | Pengiriman, ongkos angkut, QC |
| `machines` & `maintenance_logs` | `id`, `model_name`, `serial_no`, `capacity_min_kg`, `capacity_max_kg`, `power_type`, `purchase_value`, `dp_amount`, `warranty_status`, `log_date`, `type`, `cost`, `sparepart_used` | Aset mesin & perawatan |
| `cash_expenses` | `id`, `date`, `expense_type` (consumable/energy/labor/freight/sparepart/other), `amount`, `ref_batch_id`, `notes` | Pengeluaran operasional |
| `audit_logs` | `id`, `user_id`, `action`, `table_name`, `record_id`, `old_value_json`, `new_value_json`, `timestamp` | Log aktivitas sensitif |

---

## 9. Asumsi, Risiko & Strategi Mitigasi

* **Asumsi Operasional:** Sistem beroperasi untuk satu unit pengolahan terpusat terlebih dahulu; mata uang tunggal (IDR) dan satuan berat utama `kg` (presisi 2 desimal, mis. `0,25 kg`). Perhitungan harga beli dan jual mengikuti kondisi pasar dan kualitas pemilahan dari *offtaker*.
* **Risiko 1 — Uang Tabungan Nasabah Tercampur Kas Operasional:** *Mitigasi:* Dashboard menampilkan indikator terpisah **Kas Bebas Operasional** vs. **Dana Titipan (Saldo) Nasabah**, disertai peringatan bila rasio kas terhadap kewajiban saldo turun di bawah batas aman yang ditentukan Admin.
* **Risiko 2 — Selisih Berat Akibat Kadar Air & Kotoran:** *Mitigasi:* Menyediakan field kondisi sampah/potongan persentase saat penimbangan masuk dan melacak metrik rendemen per *batch* secara berkala.
* **Risiko 3 — Human Error Pencampuran Warna/Jenis Plastik:** *Mitigasi:* Validasi keras (*no-mix rule*) pada form *batch* produksi dan label kode karung berwarna di gudang barang jadi.
* **Risiko 4 — Kecurangan / Salah Input Admin:** *Mitigasi:* Larangan hapus permanen transaksi keuangan (*reversal-only*), wajib alasan koreksi, dan laporan Audit Log harian/bulanan.

---

## 10. Roadmap Implementasi (Selaras Masa Persiapan Usaha)

Mengacu pada jadwal persiapan fasilitas 60 hari di dokumen referensi (pembuatan mesin, pondasi, bak cuci, bangunan, dan pelatihan), pengembangan ERP dapat berjalan paralel agar siap dipakai saat mesin beroperasi penuh:

* **Fase 1 (Minggu 1–4 — MVP Hulu / Bank Sampah):**
  * Autentikasi Admin & Nasabah, Master Jenis/Warna & Harga Plastik, Transaksi Setoran, Buku Besar Saldo, Penarikan Dana, Cetak Struk, dan Portal Nasabah dasar.
  * *Output:* Bank Sampah sudah bisa mulai menerima dan menabung bahan baku dari Nasabah sembari menunggu instalasi mesin selesai.
* **Fase 2 (Minggu 5–8 — Operasional Produksi, Gudang & Offtaker):**
  * Modul Sortasi, *Batch* Produksi (input/output/rendemen), Gudang Multi-Tahap, pencatatan *Consumables* (*Caustic/Texapon*/energi), Surat Jalan, Kalkulator Ekspedisi per kg, dan Laporan Laba/Rugi per jenis plastik.
  * *Output:* Sistem siap mendampingi hari pertama operasional penuh pasca pelatihan 6 hari.
* **Fase 3 (Bulan 3+ — Optimasi, Aset & Skalabilitas):**
  * Modul Aset Mesin & Jadwal Servis/Garansi, *Checklist Onboarding* Mitra (jika bisnis berekspansi ke cabang/mitra binaan), notifikasi WhatsApp otomatis, *Offline Sync* PWA, dan integrasi timbangan digital (IoT).