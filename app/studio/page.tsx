"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

const selects = [
  ["dialect", "لهجة النطق", [["Classical Arabic (Fusha)", "فصحى"], ["Iraqi Arabic", "عراقية"], ["Gulf Arabic", "خليجية"], ["Levantine Arabic", "شامية"], ["Egyptian Arabic", "مصرية"]]],
  ["voice", "نوع الصوت", [["deep male baritone", "رجولي عميق"], ["warm male tenor", "رجولي دافئ"], ["high clear male", "حاد صافٍ"]]],
  ["mood", "الإحساس", [["reverent and calm", "خاشع"], ["majestic, building gradually to a powerful ending", "مهيب متصاعد"], ["energetic and uplifting", "حماسي"], ["tender and sorrowful", "شجي"]]],
  ["tempo", "سرعة الإلقاء", [["slow", "بطيء"], ["medium", "متوسط"], ["fast", "سريع"]]],
  ["echo", "الصدى", [["subtle cinematic", "سينمائي خفيف"], ["large hall", "قاعة واسعة"], ["dry", "بدون"]]],
] as const;

export default function Studio() {
  const [f, setF] = useState<Record<string, string>>({ dialect: "Classical Arabic (Fusha)", voice: "deep male baritone", mood: "reverent and calm", tempo: "slow", echo: "subtle cinematic", seconds: "30", description: "", lyrics: "", passcode: "" });
  const [choir, setChoir] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  const [blob, setBlob] = useState<Blob | null>(null);
  const [made, setMade] = useState<Record<string, string | boolean>>({});
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const preset = Object.fromEntries(["voice", "tempo", "echo", "seconds", "description"].flatMap((k) => params.has(k) ? [[k, params.get(k)!]] : []));
    setF((p) => ({ ...p, ...preset }));
    const id = params.get("track");
    if (!id || !supabase) return;
    supabase.from("tracks").select("name,settings").eq("id", id).single().then(({ data }) => {
      if (!data) return setError("تعذّر فتح العمل. سجّل الدخول من المكتبة.");
      const { choir: c, ...rest } = data.settings;
      setF((p) => ({ ...p, ...rest })); setChoir(!!c); setName(data.name);
    });
  }, []);

  async function save() {
    if (!supabase || !blob) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setStatus("سجّل الدخول من «مكتبة أعمالي» في تبويب آخر، ثم اضغط حفظ.");
    setStatus("يجري الحفظ...");
    const id = crypto.randomUUID();
    const path = `${data.user.id}/${id}.mp3`;
    const up = await supabase.storage.from("tracks").upload(path, blob, { contentType: "audio/mpeg" });
    if (up.error) return setStatus("تعذّر الحفظ. أعد المحاولة.");
    const { error: e } = await supabase.from("tracks").insert({ id, path, name: name || "مقطع بلا اسم", settings: made });
    if (e) { await supabase.storage.from("tracks").remove([path]); return setStatus("تعذّر الحفظ. أعد المحاولة."); }
    setStatus("حُفظ في مكتبتك.");
  }

  async function generate() {
    setBusy(true); setError(""); setUrl(""); setStatus("");
    const { passcode: _, ...settings } = f;
    try {
      const res = await fetch("/api/generate", { method: "POST", body: JSON.stringify({ ...f, choir }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "فشل التوليد. أعد المحاولة.");
      const audio = await res.blob();
      setBlob(audio); setMade({ ...settings, choir }); setUrl(URL.createObjectURL(audio));
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  return (<main className="space-y-4">
    <Link href="/" className="text-gold">الرئيسية</Link>
    <h1 className="text-4xl">استوديو وَتَر</h1>
    <label className="glass block"><span className="text-xl text-gold">صف لي الصوت الذي تتخيله...</span>
      <textarea className="field mt-3" rows={5} value={f.description} onChange={set("description")} /></label>
    <label className="block">كلمات الإنشاد (اختياري)<textarea className="field" rows={4} value={f.lyrics} onChange={set("lyrics")} /></label>
    <p className="text-sm opacity-70">لنطق أدق: اكتب كل شطر في سطر، وشكّل الكلمات الملتبسة (مثل: عَلَّمَ، عِلْم).</p>
    {f.lyrics.trim().split(/\s+/).length > Number(f.seconds) && <p className="text-sm text-gold">الكلمات كثيرة على هذه المدة. زد المدة أو قلّل الأسطر.</p>}
    <div className="glass grid grid-cols-2 gap-3">
      {selects.map(([key, label, options]) => <label key={key}>{label}
        <select className="field" value={f[key]} onChange={set(key)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>)}
      <label>المدة: {f.seconds} ثانية<input type="range" min={10} max={120} step={5} value={f.seconds} onChange={set("seconds")} className="w-full accent-gold" /></label>
      <label className="self-center"><input type="checkbox" checked={choir} onChange={(e) => setChoir(e.target.checked)} /> أداء جماعي</label>
    </div>
    <input className="field" type="password" placeholder="كلمة مرور الاستوديو" value={f.passcode} onChange={set("passcode")} />
    <button className="btn w-full" disabled={busy} onClick={generate}>{busy ? "يجري التوليد..." : "ولّد المقطع"}</button>
    {error && <p role="alert" className="text-red-300">{error}</p>}
    {url && <div className="glass space-y-3"><audio controls src={url} className="w-full" /><a className="btn" href={url} download="watar.mp3">نزّل المقطع</a>
      {supabase && <><input className="field" placeholder="اسم المقطع" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="btn" onClick={save} disabled={status === "يجري الحفظ..." || status === "حُفظ في مكتبتك."}>احفظ في المكتبة</button></>}
      {status && <p role="status">{status}</p>}</div>}
  </main>);
}
