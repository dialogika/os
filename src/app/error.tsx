"use client";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="gate"><Brand /><h1>Halaman gagal dimuat</h1>
    <Button onClick={reset}>Coba lagi</Button></main>;
}
