import "server-only";

/**
 * Stub integrasi timbangan digital (Fase lanjutan / NFR).
 * MVP: berat diinput manual saat penimbangan. Implementasi IoT/Bluetooth/Serial
 * (mis. timbangan via Web Bluetooth di tablet lapangan) tinggal mengimplementasikan
 * antarmuka ini tanpa mengubah form setoran.
 */
export interface WeighingService {
  /** Koneksi ke timbangan; null/throw bila tidak tersedia → fallback input manual. */
  connect(): Promise<boolean>;
  /** Berat stabil terakhir (kg) — null bila belum stabil. */
  readStableWeightKg(): Promise<number | null>;
  disconnect(): Promise<void>;
}

/** Implementasi default: input manual (tidak ada perangkat terpasang). */
export class ManualWeighingService implements WeighingService {
  async connect() {
    return false;
  }
  async readStableWeightKg() {
    return null;
  }
  async disconnect() {}
}

export function getWeighingService(): WeighingService {
  // TODO Fase lanjutan: deteksi Web Bluetooth / serial port timbangan digital.
  return new ManualWeighingService();
}