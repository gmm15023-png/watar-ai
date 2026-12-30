"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase, type Track } from "@/lib/supabase";

export default function Library() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [tracks, setTracks] = useState<(Track & { url?: string })[]>([]);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  async function load() {
    const { data, error } = await supabase!.from("tracks").select("*").order("created_at", { ascending: false });
    if (error) return setMsg("تعذّر تحميل المكتبة. أعد المحاولة.");
    setTracks(await Promise.all((data as Track[]).map(async (t) => ({
      ...t, url: (await supabase!.storage.from("tracks").createSignedUrl(t.path, 3600)).data?.signedUrl,
    }))));
  }

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_e, session) => {
      setSignedIn(!!session);
      if (session) setTimeout(load, 0); else setTracks([]);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function login() {
    const { error } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: `${location.origin}/library` } });
    setMsg(error ? "تعذّر إرسال الرابط. تحقق من البريد." : "أرسلنا رابط الدخول إلى بريدك.");
  }

  async function remove(t: Track) {
    if (!confirm(`حذف «${t.name}» نهائياً؟`)) return;
    const file = await supabase!.storage.from("tracks").remove([t.path]);
    if (file.error) return setMsg("تعذّر الحذف.");
    const row = await supabase!.from("tracks").delete().eq("id", t.id);
    if (row.error) return setMsg("تعذّر الحذف.");
    setTracks((p) => p.filter((x) => x.id !== t.id));
  }

  return (<main className="space-y-4">
    <Link href="/" className="text-gold">الرئيسية</Link>
    <h1 className="text-4xl">مكتبة أعمالي</h1>
    {!supabase && <p>لم تُضبط Supabase بعد. راجع ملف README.</p>}
    {signedIn === false && <div className="glass space-y-3">
      <input className="field" type="email" dir="ltr" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <button className="btn" onClick={login}>أرسل رابط الدخول</button></div>}
    {msg && <p role="status">{msg}</p>}
    {signedIn && !tracks.length && <p>لا توجد أعمال بعد. <Link href="/studio" className="text-gold">أنشئ أول مقطع</Link></p>}
    {tracks.map((t) => <article key={t.id} className="glass space-y-3">
      <div className="flex gap-3 items-center">
        <div className="size-14 rounded-xl" style={{ background: `linear-gradient(${parseInt(t.id.slice(0, 2), 16)}deg,#d8b46a,#3a2817)` }} />
        <div><h2 className="text-xl">{t.name}</h2>
          <p className="text-sm opacity-70">{new Date(t.created_at).toLocaleDateString("ar")} · {t.settings.seconds} ثانية · {t.settings.choir ? "جماعي" : "فردي"}</p></div>
      </div>
      {t.url && <audio controls preload="none" src={t.url} className="w-full" />}
      <div className="flex gap-4 text-gold">
        <Link href={`/studio?track=${t.id}`}>إعادة التعديل</Link>
        <Link href={`/editor?track=${t.id}`}>المحرر</Link>
        {t.url && <a href={`${t.url}&download=watar.mp3`}>تنزيل</a>}
        <button onClick={() => remove(t)} className="text-red-300">حذف</button>
      </div>
    </article>)}
  </main>);
}
