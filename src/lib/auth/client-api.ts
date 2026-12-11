"use client";
import type { User } from "firebase/auth";

export async function sessionRequest<T>(user: User, path: string, init: RequestInit = {}): Promise<T> {
  if (!path.startsWith("/api/") || /[\\\s]/.test(path)) throw new Error("Alamat layanan tidak valid.");
  const headers = new Headers(init.headers);
  const token = await user.getIdToken().catch(() => {
    throw new Error("Sesi tidak dapat diperbarui. Periksa jaringan Anda atau masuk kembali.");
  });
  headers.set("Authorization", "Bearer " + token);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(path, { ...init, headers, cache: "no-store", redirect: "error" }).catch((error: unknown) => {
    if (init.signal?.aborted) throw error;
    throw new Error("Tidak dapat terhubung ke ruang kerja. Periksa jaringan Anda.");
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(typeof payload?.error === "string" ? payload.error : "Permintaan belum berhasil. Silakan coba lagi.");
  }
  return response.json() as Promise<T>;
}
