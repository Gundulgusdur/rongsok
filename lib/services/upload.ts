import "server-only";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

/**
 * Simpan file upload (bukti transfer/kwitansi penarikan, dst.) ke public/uploads.
 * Mengembalikan path publik ("/uploads/...") atau null bila file kosong.
 * Catatan: di Vercel filesystem ephemeral — untuk produksi jangka panjang
 * pindahkan ke object storage (Neon storage / S3) tanpa mengubah pemanggil.
 */
export async function saveUpload(file: File | null | undefined, subdir: string): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = path.extname(file.name || "").toLowerCase() || ".bin";
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const dir = path.join(process.cwd(), "public", "uploads", subdir);
  await mkdir(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(dir, name), buf);
  return `/uploads/${subdir}/${name}`;
}