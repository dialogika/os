"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useTheme } from "next-themes";
import { signOut } from "firebase/auth";
import * as Dialog from "@radix-ui/react-dialog";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { Command } from "cmdk";
import { Bell, ChevronDown, ChevronRight, Home, LogOut, Menu as MenuIcon, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, UserRound, UsersRound, X } from "lucide-react";
import { toast } from "sonner";
import { clientAuth } from "@/lib/firebase/client";
import { initials } from "@/lib/utils";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Brand } from "./brand";
import { InboxPanel } from "./panels";
import { WorkspaceProvider, useWorkspace } from "./workspace-data";

const navigation = [
  { href: "/", label: "Ringkasan", icon: Home },
  { href: "/team", label: "Anggota tim", icon: UsersRound },
  { href: "/notifications", label: "Notifikasi", icon: Bell },
  { href: "/account", label: "Profil saya", icon: UserRound }
];

async function leave() {
  try { await signOut(clientAuth()); } catch { toast.error("Gagal keluar. Silakan coba lagi."); }
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, retry } = useAuth();
  const router = useRouter();
  useEffect(() => { if (state.status === "guest") router.replace("/login"); }, [state.status, router]);
  if (state.status === "error") return <main className="gate"><Brand /><h1>Akses ruang kerja</h1><p role="alert">{state.message}</p>
    <Button onClick={retry}>Coba lagi</Button><Button variant="outline" onClick={leave}>Keluar</Button></main>;
  if (state.status !== "ready") return <main className="gate" role="status"><Brand /><p>Memeriksa sesi Anda…</p></main>;
  return <WorkspaceProvider key={state.session.uid + state.session.role + state.session.division} session={state.session} user={state.user}>
    <Shell>{children}</Shell></WorkspaceProvider>;
}

function Shell({ children }: { children: ReactNode }) {
  const { session, team, inbox, bridge } = useWorkspace();
  const router = useRouter(); const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [command, setCommand] = useState(false);
  const [bell, setBell] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const entries = navigation.filter((item) => item.href !== "/team" || session.role !== "mentor");
  const title = entries.find((item) => item.href === path)?.label ?? "Ruang kerja";
  useEffect(() => {
    try { setCollapsed(localStorage.getItem("os-sidebar") === "compact"); } catch {}
    function shortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault(); setCommand((open) => !open);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);
  const closeNav = () => setMobile(false);
  const unread = inbox.data?.unread ?? 0;
  function sidebar(compact: boolean) {
    return <><Link href="/" onClick={closeNav} className="side-brand"><Brand compact={compact} /></Link>
      <nav aria-label="Navigasi ruang kerja"><span className="nav-caption">{compact ? "·" : "RUANG KERJA"}</span>
        {entries.map(({ href, label, icon: Icon }) => <Link key={href} href={href} onClick={closeNav} title={label}
          aria-label={label} className={"nav-item " + (path === href ? "active" : "")} aria-current={path === href ? "page" : undefined}>
          <Icon size={18} />{!compact && <>{label}{href === "/notifications" && unread > 0 && <b className="count">{unread}</b>}</>}</Link>)}</nav>
      <div className="side-bottom">{!compact && team.data && <Link href="/team" onClick={closeNav} className="presence"><span className="dot online" />{team.data.length} anggota online</Link>}
        <Menu.Root><Menu.Trigger className="profile-control" aria-label="Menu akun"><span className="avatar">{initials(session.name)}</span>
          {!compact && <><span className="profile-copy"><strong>{session.name}</strong><small>{session.division}</small></span><ChevronDown size={14}/></>}</Menu.Trigger>
          <Menu.Portal><Menu.Content className="menu" sideOffset={6}><Menu.Item onSelect={() => { closeNav(); router.push("/account"); }}><UserRound size={16} />Profil saya</Menu.Item>
            <Menu.Item onSelect={leave}><LogOut size={16} />Keluar</Menu.Item></Menu.Content></Menu.Portal></Menu.Root></div></>;
  }
  return <div className={"shell " + (collapsed ? "compact" : "")}><a href="#content" className="skip-link">Ke konten utama</a>
    <aside className="sidebar">{sidebar(collapsed)}</aside>
    <Dialog.Root open={mobile} onOpenChange={setMobile}><Dialog.Portal><Dialog.Overlay className="overlay" />
      <Dialog.Content className="mobile-drawer" aria-describedby={undefined}><Dialog.Title className="sr-only">Navigasi</Dialog.Title>
        <Dialog.Close className="mobile-close" aria-label="Tutup navigasi"><X size={18} /></Dialog.Close>{sidebar(false)}</Dialog.Content></Dialog.Portal></Dialog.Root>
    <div className="work-main"><header className="topbar">
      <Button variant="ghost" size="icon" className="desktop-toggle" aria-label={collapsed ? "Perluas navigasi" : "Ringkas navigasi"} onClick={() => {
        setCollapsed(!collapsed); try { localStorage.setItem("os-sidebar", collapsed ? "wide" : "compact"); } catch {}
      }}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</Button>
      <Button variant="ghost" size="icon" className="mobile-toggle" aria-label="Buka navigasi" onClick={() => setMobile(true)}><MenuIcon size={19} /></Button>
      <div className="crumb"><span>Ruang kerja</span><ChevronRight size={14} /><strong>{title}</strong></div><div className="top-actions">
        <button className="search-trigger" aria-label="Cari di ruang kerja" onClick={() => setCommand(true)}><Search size={16} /><span>Cari di ruang kerja</span><kbd>⌘ K</kbd></button>
        {bridge.data && bridge.data.status !== "unavailable" && <span className="bridge-pill"><i className={"dot " + bridge.data.status} />Mac Mini {bridge.data.status === "online" ? "online" : "sedang offline"}</span>}
        <Button variant="ghost" size="icon" aria-label="Ganti tema" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
          <Moon size={18} className="dark:hidden" /><Sun size={18} className="hidden dark:block" /></Button>
        <Button variant="ghost" size="icon" className="bell" aria-label={`Notifikasi, ${unread} belum dibaca`} onClick={() => setBell(true)}>
          <Bell size={18} />{unread > 0 && <i />}</Button></div></header>
      <main id="content" className="content">{children}</main></div>
    <Dialog.Root open={command} onOpenChange={setCommand}><Dialog.Portal><Dialog.Overlay className="overlay" />
      <Dialog.Content className="dialog" aria-describedby={undefined}><Dialog.Title className="sr-only">Pencarian ruang kerja</Dialog.Title>
        <Command label="Pencarian ruang kerja"><div className="command-field"><Search size={18} /><Command.Input placeholder="Cari halaman atau tindakan…" />
          <Dialog.Close aria-label="Tutup pencarian"><X size={16} /></Dialog.Close></div><Command.List>
          <Command.Empty>Hasil tidak ditemukan.</Command.Empty><Command.Group heading="Halaman">
          {entries.map(({ href, label, icon: Icon }) => <Command.Item key={href} onSelect={() => { setCommand(false); router.push(href); }}><Icon size={17} />{label}</Command.Item>)}</Command.Group>
          <Command.Group heading="Tindakan"><Command.Item onSelect={() => { setCommand(false); setTheme(resolvedTheme === "dark" ? "light" : "dark"); }}><Sun size={17} />Ganti tema</Command.Item></Command.Group>
        </Command.List></Command></Dialog.Content></Dialog.Portal></Dialog.Root>
    <Dialog.Root open={bell} onOpenChange={setBell}><Dialog.Portal><Dialog.Overlay className="overlay" /><Dialog.Content className="dialog inbox-dialog" aria-describedby={undefined}>
      <Dialog.Title className="sr-only">Kotak notifikasi</Dialog.Title><Dialog.Close className="dialog-close" aria-label="Tutup notifikasi"><X size={18} /></Dialog.Close>
      <InboxPanel /></Dialog.Content></Dialog.Portal></Dialog.Root></div>;
}
