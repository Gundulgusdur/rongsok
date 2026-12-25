"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";
import { fmt2 } from "@/lib/services/deposit";

export type FormState = { message?: string } | undefined;

const ExpenseSchema = z.object({
  expenseType: z.enum(["CONSUMABLE", "ENERGY", "LABOR", "FREIGHT", "SPAREPART", "OTHER"]),
  amount: z.coerce.number().min(0),
  date: z.string().optional(),
  notes: z.string().optional(),
});

/** Catat pengeluaran operasional (Modul H). */
export async function addExpenseAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = ExpenseSchema.safeParse({
    expenseType: formData.get("expenseType"),
    amount: formData.get("amount"),
    date: formData.get("date") || undefined,
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }
  const d = parsed.data;
  const expense = await db.orm.public.CashExpense.create({
    date: d.date ? new Date(d.date) : new Date(),
    expenseType: d.expenseType,
    amount: fmt2(d.amount),
    notes: d.notes?.trim() || null,
    createdById: admin.id,
  });
  await recordAudit({
    userId: admin.id,
    action: "CREATE",
    tableName: "CashExpense",
    recordId: expense.id,
    newValue: { expenseType: d.expenseType, amount: fmt2(d.amount) },
  });
  redirect("/admin/keuangan/pengeluaran");
}