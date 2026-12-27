/**
 * Seed master data awal (FR-B1, FR-E1, FR-F1, FR-G1, FR-G2).
 * Jalankan: npm run db:seed
 * Idempoten: aman dijalankan berulang.
 */
import bcrypt from "bcryptjs";
import { MENUS } from "@/lib/menu";
import { db } from "./db";

async function main() {
  // ---------- Role bawaan (role dinamis — bisa ditambah lewat /admin/roles) ----------
  const adminPerms = MENUS.filter((m) => m.area === "ADMIN").map((m) => m.key);
  const portalPerms = MENUS.filter((m) => m.area === "PORTAL").map((m) => m.key);

  let adminRole = await db.orm.public.Role.where({ name: "ADMIN" }).first();
  if (!adminRole) {
    adminRole = await db.orm.public.Role.create({
      name: "ADMIN",
      label: "Admin",
      area: "ADMIN",
      permissions: adminPerms,
      isSystem: true,
    });
  }
  let nasabahRole = await db.orm.public.Role.where({ name: "NASABAH" }).first();
  if (!nasabahRole) {
    nasabahRole = await db.orm.public.Role.create({
      name: "NASABAH",
      label: "Nasabah",
      area: "PORTAL",
      permissions: portalPerms,
      isSystem: true,
    });
  }

  // Sinkronkan izin role sistem dengan katalog menu (idempoten — menambah
  // menu baru seperti Analitik & Bantuan ke role yang sudah ada).
  await db.orm.public.Role.where({ name: "ADMIN" }).updateFirst({ permissions: adminPerms });
  await db.orm.public.Role.where({ name: "NASABAH" }).updateFirst({ permissions: portalPerms });

  // ---------- Cabang default ----------
  let branch = await db.orm.public.Branch.where({ code: "BS01" }).first();
  if (!branch) {
    branch = await db.orm.public.Branch.create({
      code: "BS01",
      name: "Bank Sampah Pusat",
      address: "Jakarta / Bekasi",
    });
  }

  // ---------- User Admin ----------
  let admin = await db.orm.public.User.where({ phone: "081100000000" }).first();
  if (!admin) {
    admin = await db.orm.public.User.create({
      role: adminRole.name,
      name: "Admin Bank Sampah",
      phone: "081100000000",
      email: "admin@banksampah.test",
      passwordHash: await bcrypt.hash("admin123", 10),
      status: "ACTIVE",
      branchId: branch.id,
    });
  }

  // ---------- Nasabah contoh ----------
  const existingNasabah = await db.orm.public.User
    .where({ phone: "081234567890" })
    .first();
  if (!existingNasabah) {
    const nasabah = await db.orm.public.User.create({
      role: nasabahRole.name,
      name: "Budi Santoso",
      phone: "081234567890",
      email: "budi@contoh.test",
      passwordHash: await bcrypt.hash("nasabah123", 10),
      status: "ACTIVE",
      branchId: branch.id,
    });
    await db.orm.public.NasabahProfile.create({
      userId: nasabah.id,
      accountNo: "BS-0001",
      address: "Contoh alamat nasabah",
      defaultMethod: "CASH",
      balance: "0",
    });
    console.log(`Nasabah contoh dibuat: ${nasabah.name} (${nasabah.phone})`);
  }

  // ---------- Gudang (FR-E1) ----------
  const warehouses = [
    { code: "WH-RAW", name: "Bahan Baku Masuk / Belum Disortir" },
    { code: "WH-SORT", name: "Bahan Baku Terpilah (Jenis & Warna)" },
    { code: "WH-FG", name: "Barang Jadi / Cacahan (Flakes) Siap Kirim" },
    { code: "WH-SUP", name: "Bahan Habis Pakai & Suku Cadang" },
  ];
  for (const wh of warehouses) {
    const exists = await db.orm.public.Warehouse.where({ code: wh.code }).first();
    if (!exists) await db.orm.public.Warehouse.create(wh);
  }

  // ---------- Kategori Plastik (FR-B1) ----------
  // Seed SORTED (untuk setoran/sortasi) + FLAKES (untuk stok jadi per jenis & warna).
  const sortedCategories: Array<{
    polymer: "PET" | "PP" | "LD" | "HDPE" | "RESIDU";
    color: string | null;
    name: string;
    buy: number;
    sell: number;
  }> = [
    { polymer: "PET", color: "Bening", name: "PET Bening (Botol Air Kemasan)", buy: 3500, sell: 5500 },
    { polymer: "PET", color: "Biru Muda", name: "PET Biru Muda", buy: 2500, sell: 4500 },
    { polymer: "PET", color: "Hijau", name: "PET Hijau", buy: 2500, sell: 4500 },
    { polymer: "PP", color: "Bening", name: "PP Bening (Gelas Minuman Kemasan)", buy: 3000, sell: 5000 },
    { polymer: "PP", color: "Warna/Sablon", name: "PP Warna/Sablon (Gelas Plastik)", buy: 2000, sell: 4000 },
    { polymer: "LD", color: null, name: "LD (Botol Infus & Tutup Galon)", buy: 3000, sell: 5000 },
    { polymer: "HDPE", color: null, name: "HDPE (Botol Oli, Sampo, Lotion, Bedak)", buy: 3000, sell: 5000 },
    { polymer: "RESIDU", color: null, name: "Non-Plastik / Residu", buy: 0, sell: 0 },
  ];

  let sortOrder = 0;
  for (const cat of sortedCategories) {
    let category = await db.orm.public.PlasticCategory
      .where({ name: cat.name })
      .first();
    if (!category) {
      category = await db.orm.public.PlasticCategory.create({
        polymerCode: cat.polymer,
        color: cat.color,
        stage: "SORTED",
        name: cat.name,
        sortOrder: sortOrder++,
      });
    }

    // Harga awal bila belum ada (placeholder — sesuaikan harga pasar)
    const priceCount = await db.orm.public.PriceHistory
      .where({ categoryId: category.id })
      .aggregate((a) => ({ n: a.count() }));
    if (priceCount.n === 0) {
      await db.orm.public.PriceHistory.create({
        categoryId: category.id,
        buyPricePerKg: String(cat.buy),
        sellPricePerKg: String(cat.sell),
        createdById: admin.id,
        note: "Harga seed awal (placeholder)",
      });
    }

    // Varian FLAKES untuk stok jadi WH-FG (kecuali residu) + harga jualnya
    if (cat.polymer !== "RESIDU") {
      const flakesName = `${cat.name} (Flakes)`;
      let flakes = await db.orm.public.PlasticCategory
        .where({ name: flakesName })
        .first();
      if (!flakes) {
        flakes = await db.orm.public.PlasticCategory.create({
          polymerCode: cat.polymer,
          color: cat.color,
          stage: "FLAKES",
          name: flakesName,
          sortOrder: sortOrder++,
        });
      }
      const flakePriceCount = await db.orm.public.PriceHistory
        .where({ categoryId: flakes.id })
        .aggregate((a) => ({ n: a.count() }));
      if (flakePriceCount.n === 0) {
        await db.orm.public.PriceHistory.create({
          categoryId: flakes.id,
          buyPricePerKg: String(cat.buy),
          sellPricePerKg: String(cat.sell + 1500),
          createdById: admin.id,
          note: "Harga seed flakes (placeholder — jual +1500 dari bahan)",
        });
      }
    }
  }

  // ---------- Mesin (FR-G1 seed template) ----------
  const machines = [
    {
      modelName: "MB MC20 inch",
      capacityMinKg: "1000",
      capacityMaxKg: "3000",
      powerType: "Motor 20 HP 3 phase / diesel 28 PK",
      notes: "Kapasitas referensi per 8 jam kerja",
    },
    {
      modelName: "MB MC14 inch",
      capacityMinKg: "300",
      capacityMaxKg: "500",
      powerType: "Motor 10 HP 3 phase / diesel 22 PK",
      notes: "Kapasitas referensi per 8 jam kerja",
    },
    {
      modelName: "MB MC10 inch Plus",
      capacityMinKg: "50",
      capacityMaxKg: "100",
      powerType: "Motor 2 HP 1 phase",
      notes: "Kapasitas referensi per 8 jam kerja",
    },
  ];
  for (const m of machines) {
    const exists = await db.orm.public.Machine
      .where({ modelName: m.modelName })
      .first();
    if (!exists) {
      await db.orm.public.Machine.create({
        modelName: m.modelName,
        capacityMinKg: m.capacityMinKg,
        capacityMaxKg: m.capacityMaxKg,
        powerType: m.powerType,
        notes: m.notes,
      });
    }
  }

  // ---------- Offtaker (FR-F1) ----------
  const offtakerExists = await db.orm.public.Offtaker
    .where({ name: "PT. Majestic Buana Group" })
    .first();
  if (!offtakerExists) {
    await db.orm.public.Offtaker.create({
      name: "PT. Majestic Buana Group",
      qcSpecs: "Pembelian 100% hasil produksi sesuai standar kualitas (kebersihan & kadar air)",
      freePickupZones: ["Jakarta", "Bekasi"],
      truckCapacityKg: "20000",
    });
  }

  // ---------- Bahan habis pakai (WH-SUP) ----------
  const consumables = [
    { name: "Caustic", unit: "kg", minStock: "25" },
    { name: "Texapon", unit: "kg", minStock: "10" },
    { name: "Vanbelt", unit: "PCS", minStock: "2" },
    { name: "Pisau Mesin", unit: "PCS", minStock: "4" },
    { name: "Karung", unit: "PCS", minStock: "100" },
    { name: "Solar (Diesel)", unit: "L", minStock: "50" },
  ];
  for (const c of consumables) {
    const exists = await db.orm.public.ConsumableItem
      .where({ name: c.name })
      .first();
    if (!exists) await db.orm.public.ConsumableItem.create(c);
  }

  // ---------- Checklist onboarding 60 hari (FR-G2) ----------
  const checklistCount = await db.orm.public.OnboardingChecklistItem.aggregate(
    (a) => ({ n: a.count() }),
  );
  if (checklistCount.n === 0) {
    const items = [
      "Pembayaran DP mesin",
      "Pembuatan mesin (30 hari kerja)",
      "Pengadaan & sortasi awal bahan baku",
      "Pelunasan mesin",
      "Pengiriman mesin",
      "Pemasangan & pengeringan pondasi",
      "Pembuatan bak & bangunan",
      "Pelatihan 6 hari bersama trainer",
    ];
    for (let i = 0; i < items.length; i++) {
      await db.orm.public.OnboardingChecklistItem.create({
        label: items[i]!,
        sortKey: i + 1,
      });
    }
  }

  console.log("Seed selesai ✔");
  console.log("Login admin   : 081100000000 / admin123");
  console.log("Login nasabah : 081234567890 / nasabah123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });