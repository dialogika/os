"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, Check, Inbox as InboxIcon, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { sessionRequest } from "@/lib/auth/client-api";
import { initials, wibDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "./workspace-data";

function LoadState({ error, retry }: { error: string; retry: () => void }) {
  return <div className="empty" role="status">{error || "Memuat…"}{error && <Button variant="outline" onClick={retry}>Coba lagi</Button>}</div>;
}

export function InboxPanel({ compact = false }: { compact?: boolean }) {
  const { inbox, user } = useWorkspace();
  const [pending, setPending] = useState<string | null>(null);
  const items = inbox.data?.items.slice(0, compact ? 4 : 30);
  async function markRead(id: string) {
    setPending(id);
    try {
      await sessionRequest(user, "/api/notifications", { method: "PATCH", body: JSON.stringify({ id }) });
      inbox.refresh();
    } catch { toast.error("Notifikasi belum berhasil ditandai."); }
    finally { setPending(null); }
  }
  return <section className="card"><div className="card-heading"><Bell size={18} /><h2>Notifikasi saya</h2>
    {compact && <Link href="/notifications" aria-label="Lihat semua notifikasi"><ArrowUpRight size={18} /></Link>}</div>
    {!items ? <LoadState error={inbox.error} retry={inbox.refresh} /> : !items.length ?
      <div className="empty"><InboxIcon size={25} /><span>Belum ada notifikasi.</span></div> :
      <ul className="data-list">{items.map((item) => <li key={item.id}>
        <div className="grow"><strong>{item.title}</strong><p>{item.body}</p>{item.createdAt !== null &&
          <small>{wibDate(item.createdAt, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} WIB</small>}</div>
        {!item.read && <Button variant="outline" size="icon" disabled={!!pending} aria-label="Tandai sudah dibaca" onClick={() => markRead(item.id)}><Check size={16} /></Button>}
      </li>)}</ul>}
  </section>;
}

export function TeamPanel({ compact = false }: { compact?: boolean }) {
  const { team, session } = useWorkspace();
  if (session.role === "mentor") return <p className="muted">Daftar tim khusus staf internal.</p>;
  const members = team.data?.slice(0, compact ? 5 : 100);
  return <section className="card"><div className="card-heading"><UsersRound size={19} /><h2>Tim sedang online</h2>
    {compact && <Link href="/team" aria-label="Lihat tim sedang online"><ArrowUpRight size={18} /></Link>}</div>
    {!members ? <LoadState error={team.error} retry={team.refresh} /> : !members.length ?
      <div className="empty">Belum ada rekan tim yang aktif.</div> :
      <ul className="data-list">{members.map((member) => <li key={member.uid}>
        <span className="avatar">{initials(member.name)}</span><div className="grow"><strong>{member.name}{member.uid === session.uid ? " (Anda)" : ""}</strong>
        <p>{member.division}</p></div><span className="dot online" aria-label="Online" /></li>)}</ul>}
  </section>;
}

export function Overview() {
  const { session, inbox, team } = useWorkspace();
  const date = wibDate(new Date(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return <><header className="page-head"><span className="eyebrow">{date} · WIB</span><h1>Halo, {session.name.split(/\s+/)[0]}.</h1></header>
    <section className="overview-banner"><div><span className="pill">{session.division}</span><h2>Ruang kerja Anda</h2>
      <Link href="/account">Lihat profil <ArrowUpRight size={16} /></Link></div>
      <div className="banner-art" aria-hidden="true"><i /><i /><i /><i /></div></section>
    <div className="section-heading"><h2>Ringkasan hari ini</h2></div>
    <div className="stats"><Link className="stat" href="/notifications"><Bell size={19} /><div><span>Notifikasi belum dibaca</span><strong>{inbox.data?.unread ?? "—"}</strong></div><ArrowUpRight size={15} /></Link>
    {session.role !== "mentor" && <Link className="stat" href="/team"><UsersRound size={19} /><div><span>Anggota tim online</span><strong>{team.data?.length ?? "—"}</strong></div><ArrowUpRight size={15} /></Link>}</div>
    <div className="panels"><InboxPanel compact />{session.role !== "mentor" && <TeamPanel compact />}</div></>;
}

export function Account() {
  const { session } = useWorkspace();
  return <><header className="page-head"><h1>Profil saya</h1></header><section className="card"><div className="card-heading"><span className="avatar">{initials(session.name)}</span><h2>{session.name}</h2></div>
    <dl className="account-grid">{Object.entries({ Email: session.email || "Belum tersedia", Divisi: session.division,
      Peran: { owner: "Pemilik", staff: "Staf", mentor: "Mentor" }[session.role] }).map(([key, value]) =>
        <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl></section></>;
}
