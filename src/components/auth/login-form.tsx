"use client";
import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { clientAuth } from "@/lib/firebase/client";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth-provider";

export function LoginForm() {
  const router = useRouter();
  const { state, retry } = useAuth();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (state.status === "ready") router.replace("/"); }, [state.status, router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await signInWithEmailAndPassword(clientAuth(), String(form.get("email")).trim(), String(form.get("password")));
    } catch (cause) {
      const code = cause && typeof cause === "object" && "code" in cause ? cause.code : "";
      setError(code === "auth/network-request-failed" ? "Koneksi terputus. Periksa jaringan Anda." :
        code === "auth/too-many-requests" ? "Terlalu banyak percobaan. Coba lagi nanti." :
        "Gagal masuk. Periksa email dan kata sandi Anda.");
    } finally { setBusy(false); }
  }
  return <main className="login">
    <aside className="login-art"><Brand /><div className="ribbon-art" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <div className="poster-title">Ruang kerja<br /><em>Dialogika.</em></div></aside>
    <section className="login-panel"><div className="login-form">
      <div className="mobile-brand"><Brand /></div>
      <h1>Masuk ke ruang kerja</h1><p className="muted">Gunakan akun tim Dialogika Anda.</p>
      {state.status === "error" ? <div className="stack"><p role="alert" className="error">{state.message}</p>
        <Button onClick={retry}>Coba lagi</Button><Button variant="outline" onClick={async () => {
          try { await signOut(clientAuth()); } catch { retry(); }
        }}>Ganti akun</Button></div> :
        <form onSubmit={submit} className="stack">
          <label>Email<div className="field"><Mail size={17} /><input type="email" name="email" required autoComplete="username" placeholder="nama@dialogika.co" /></div></label>
          <label htmlFor="password">Kata sandi</label><div className="field password"><LockKeyhole size={17} />
            <input id="password" name="password" required type={visible ? "text" : "password"} autoComplete="current-password" />
            <button type="button" aria-label={visible ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff size={17} /> : <Eye size={17} />}</button></div>
          {error && <p role="alert" className="error">{error}</p>}
          <Button disabled={busy || state.status !== "guest"}>{busy || state.status !== "guest" ? "Memeriksa sesi…" : "Masuk"}<ArrowRight size={17} /></Button>
        </form>}
    </div></section>
  </main>;
}
