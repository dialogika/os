import Link from "next/link";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return <main className="gate"><Brand /><h1>Halaman tidak ditemukan</h1>
    <Button asChild><Link href="/">Kembali ke ruang kerja</Link></Button></main>;
}
