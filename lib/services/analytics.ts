import "server-only";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";

const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const lastMonthKeys = (n: number): string[] => {
  const out: string[] = [];
  const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d);
    x.setMonth(d.getMonth() - i);
    out.push(monthKey(x));
  }
  return out;
};

export type AnalyticsData = {
  kpi: { totalKg: number; totalStruk: number; activeNasabah: number; totalNasabah: number };
  heat: { day: number; hour: number; n: number; kg: number }[];
  trend: { month: string; kg: number; n: number; value: number }[];
  mix: { month: string; categories: { name: string; kg: number }[] }[];
  freqDist: { label: string; n: number }[];
  topSavers: { name: string; kg: number; n: number }[];
  cohort: { month: string; n: number }[];
  kecamatan: { name: string; users: number; kg: number }[];
  machines: { name: string; hours30d: number; utilPct: number }[];
  margin: { month: string; buyPerKg: number; sellPerKg: number; margin: number }[];
  offtakers: { name: string; kg: number; sharePct: number }[];
};

/** Analisa kebiasaan (waktu, barang, transaksi nasabah) + sinyal ekspansi. */
export async function getAnalytics(): Promise<AnalyticsData> {
  const months = lastMonthKeys(12);

  const [deposits, categories, users, profiles, invoices, shipments, offtakers, usageLogs, machines] =
    await Promise.all([
      db.orm.public.DepositTransaction
        .where((t) => and(t.deletedAt.isNull()))
        .orderBy((t) => t.trxDate.asc())
        .all(),
      db.orm.public.PlasticCategory.all(),
      db.orm.public.User.all(),
      db.orm.public.NasabahProfile.all(),
      db.orm.public.Invoice.all(),
      db.orm.public.OfftakerShipment.all(),
      db.orm.public.Offtaker.all(),
      db.orm.public.MachineUsageLog.all(),
      db.orm.public.Machine.all(),
    ]);

  const trxIds = deposits.map((d) => d.id);
  const items = trxIds.length
    ? await db.orm.public.DepositItem.where((i) => i.transactionId.in(trxIds)).all()
    : [];

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const userMap = new Map(users.map((u) => [u.id, u.name]));
  const offtakerMap = new Map(offtakers.map((o) => [o.id, o.name]));

  // ---------- KPI ----------
  const now = Date.now();
  const DAY30 = 30 * 24 * 3600 * 1000;
  const lastByUser = new Map<string, number>();
  let totalKg = 0;
  for (const d of deposits) {
    totalKg += Number(d.totalWeightKg);
    const t = new Date(d.trxDate).getTime();
    const prev = lastByUser.get(d.nasabahId);
    if (!prev || t > prev) lastByUser.set(d.nasabahId, t);
  }
  const activeNasabah = [...lastByUser.values()].filter((t) => now - t <= DAY30).length;

  // ---------- Kebiasaan WAKTU (heatmap hari × jam) ----------
  const heatMap = new Map<string, { n: number; kg: number }>();
  for (const d of deposits) {
    const dt = new Date(d.trxDate);
    const key = `${dt.getDay()}-${dt.getHours()}`;
    const cell = heatMap.get(key) ?? { n: 0, kg: 0 };
    cell.n += 1;
    cell.kg += Number(d.totalWeightKg);
    heatMap.set(key, cell);
  }
  const heat: AnalyticsData["heat"] = [];
  for (let day = 0; day < 7; day++) {
    for (let hour = 0; hour < 24; hour++) {
      const c = heatMap.get(`${day}-${hour}`);
      if (c) heat.push({ day, hour, n: c.n, kg: c.kg });
    }
  }

  // ---------- Tren & mix bulanan ----------
  const trendMap = new Map<string, { kg: number; n: number; value: number }>();
  const mixMap = new Map<string, Map<string, number>>();
  const buyMap = new Map<string, { cost: number; kg: number }>();
  for (const m of months) {
    trendMap.set(m, { kg: 0, n: 0, value: 0 });
    mixMap.set(m, new Map());
    buyMap.set(m, { cost: 0, kg: 0 });
  }
  const itemByTrx = new Map<string, typeof items>();
  for (const it of items) {
    const list = itemByTrx.get(it.transactionId) ?? [];
    list.push(it);
    itemByTrx.set(it.transactionId, list);
  }
  for (const d of deposits) {
    const mk = monthKey(new Date(d.trxDate));
    if (!trendMap.has(mk)) continue;
    const t = trendMap.get(mk)!;
    t.kg += Number(d.totalWeightKg);
    t.n += 1;
    t.value += Number(d.totalAmount);
    const mix = mixMap.get(mk)!;
    const buy = buyMap.get(mk)!;
    for (const it of itemByTrx.get(d.id) ?? []) {
      const name = catMap.get(it.categoryId) ?? "?";
      mix.set(name, (mix.get(name) ?? 0) + Number(it.weightKg));
      buy.cost += Number(it.unitPrice) * Number(it.weightKg);
      buy.kg += Number(it.weightKg);
    }
  }
  const trend = months.map((m) => ({ month: m, ...trendMap.get(m)! }));
  const mix = months.map((m) => ({
    month: m,
    categories: [...(mixMap.get(m)?.entries() ?? [])]
      .map(([name, kg]) => ({ name, kg }))
      .sort((a, b) => b.kg - a.kg)
      .slice(0, 5),
  }));

  // ---------- Kebiasaan NASABAH ----------
  const perUser = new Map<string, { n: number; kg: number; first: number; last: number }>();
  for (const d of deposits) {
    const t = new Date(d.trxDate).getTime();
    const cur = perUser.get(d.nasabahId) ?? { n: 0, kg: 0, first: t, last: t };
    cur.n += 1;
    cur.kg += Number(d.totalWeightKg);
    cur.first = Math.min(cur.first, t);
    cur.last = Math.max(cur.last, t);
    perUser.set(d.nasabahId, cur);
  }
  const buckets = [
    { label: "1×", test: (n: number) => n === 1 },
    { label: "2–3×", test: (n: number) => n >= 2 && n <= 3 },
    { label: "4–7×", test: (n: number) => n >= 4 && n <= 7 },
    { label: "8×+", test: (n: number) => n >= 8 },
  ];
  const freqDist = buckets.map((b) => ({
    label: b.label,
    n: [...perUser.values()].filter((u) => b.test(u.n)).length,
  }));
  const topSavers = [...perUser.entries()]
    .map(([id, u]) => ({ name: userMap.get(id) ?? "—", kg: u.kg, n: u.n }))
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 5);
  const cohortMap = new Map<string, number>();
  for (const u of perUser.values()) {
    const mk = monthKey(new Date(u.first));
    cohortMap.set(mk, (cohortMap.get(mk) ?? 0) + 1);
  }
  const cohort = [...cohortMap.entries()]
    .map(([month, n]) => ({ month, n }))
    .sort((a, b) => a.month.localeCompare(b.month))
    .slice(-12);

  // ---------- Ekspansi: kecamatan ----------
  const kecMap = new Map<string, { users: number; kg: number }>();
  for (const p of profiles) {
    const name = p.kecamatan?.trim() || "Tanpa kecamatan";
    const cur = kecMap.get(name) ?? { users: 0, kg: 0 };
    cur.users += 1;
    const u = perUser.get(p.userId);
    cur.kg += u?.kg ?? 0;
    kecMap.set(name, cur);
  }
  const kecamatan = [...kecMap.entries()]
    .map(([name, v]) => ({ name, users: v.users, kg: v.kg }))
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 8);

  // ---------- Ekspansi: utilisasi mesin (30 hari) ----------
  const since30 = now - 30 * 24 * 3600 * 1000;
  const hoursByMachine = new Map<string, number>();
  for (const l of usageLogs) {
    if (new Date(l.logDate).getTime() < since30) continue;
    hoursByMachine.set(l.machineId, (hoursByMachine.get(l.machineId) ?? 0) + Number(l.hours));
  }
  const machinesOut = machines.map((m) => {
    const hours = hoursByMachine.get(m.id) ?? 0;
    const utilPct = Math.round((hours / (8 * 22)) * 100); // referensi 8 jam × 22 hari kerja
    return { name: m.modelName, hours30d: hours, utilPct };
  });

  // ---------- Margin tren (beli vs jual per kg) ----------
  const sellMap = new Map<string, { rev: number; kg: number }>();
  for (const inv of invoices) {
    const mk = monthKey(new Date(inv.issuedDate));
    if (!sellMap.has(mk)) sellMap.set(mk, { rev: 0, kg: 0 });
    const s = sellMap.get(mk)!;
    s.rev += Number(inv.totalAmount);
  }
  for (const sh of shipments) {
    const mk = monthKey(new Date(sh.sentDate));
    if (!sellMap.has(mk)) sellMap.set(mk, { rev: 0, kg: 0 });
    sellMap.get(mk)!.kg += Number(sh.receivedWeightKg ?? 0);
  }
  const margin = months.map((m) => {
    const buy = buyMap.get(m)!;
    const sell = sellMap.get(m) ?? { rev: 0, kg: 0 };
    const buyPerKg = buy.kg > 0 ? buy.cost / buy.kg : 0;
    const sellPerKg = sell.kg > 0 ? sell.rev / sell.kg : 0;
    return { month: m, buyPerKg, sellPerKg, margin: sellPerKg - buyPerKg };
  });

  // ---------- Ketergantungan offtaker ----------
  const kgByOfftaker = new Map<string, number>();
  let totalShippedKg = 0;
  for (const sh of shipments) {
    const kg = Number(sh.receivedWeightKg ?? 0);
    kgByOfftaker.set(sh.offtakerId, (kgByOfftaker.get(sh.offtakerId) ?? 0) + kg);
    totalShippedKg += kg;
  }
  const offtakersOut = [...kgByOfftaker.entries()]
    .map(([id, kg]) => ({
      name: offtakerMap.get(id) ?? "—",
      kg,
      sharePct: totalShippedKg > 0 ? Math.round((kg / totalShippedKg) * 100) : 0,
    }))
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 5);

  return {
    kpi: {
      totalKg,
      totalStruk: deposits.length,
      activeNasabah,
      totalNasabah: profiles.length,
    },
    heat,
    trend,
    mix,
    freqDist,
    topSavers,
    cohort,
    kecamatan,
    machines: machinesOut,
    margin,
    offtakers: offtakersOut,
  };
}
