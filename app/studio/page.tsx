"use client";
import { useState } from "react";
import Link from "next/link";

const selects = [
  ["voice", "نوع الصوت", [["deep male baritone", "رجولي عميق"], ["warm male tenor", "رجولي دافئ"], ["high clear male", "حاد صافٍ"]]],
  ["mood", "الإحساس", [["reverent and calm", "خاشع"], ["majestic, building gradually to a powerful ending", "مهيب متصاعد"], ["energetic and uplifting", "حماسي"], ["tender and sorrowful", "شجي"]]],
  ["tempo", "سرعة الإلقاء", [["slow", "بطيء"], ["medium", "متوسط"], ["fast", "سريع"]]],
  ["echo", "الصدى", [["subtle cinematic", "سينمائي خفيف"], ["large hall", "قاعة واسعة"], ["dry", "بدون"]]],
] as const;

export default function Studio() {
  const [f, setF] = useState<Record<string, string>>({ voice: "deep male baritone", mood: "reverent and calm", tempo: "slow", echo: "subtle cinematic", seconds: "30", description: "", lyrics: "", passcode: "" });
  const [choir, setChoir] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  async function generate() {
    setBusy(true); setError(""); setUrl("");
    try {
      const res = await fetch("/api/generate", { method: "POST", body: JSON.stringify({ ...f, choir }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || "فشل التوليد. أعد المحاولة.");
      setUrl(URL.createObjectURL(await res.blob()));
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  return (<main className="space-y-4">
    <Link href="/" className="text-gold">الرئيسية</Link>
    <h1 className="text-4xl">استوديو وَتَر</h1>
    <label className="glass block"><span className="text-xl text-gold">صف لي الصوت الذي تتخيله...</span>
      <textarea className="field mt-3" rows={5} value={f.description} onChange={set("description")} /></label>
    <label className="block">كلمات الإنشاد (اختياري)<textarea className="field" rows={4} value={f.lyrics} onChange={set("lyrics")} /></label>
    <div className="glass grid grid-cols-2 gap-3">
      {selects.map(([key, label, options]) => <label key={key}>{label}
        <select className="field" value={f[key]} onChange={set(key)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>)}
      <label>المدة: {f.seconds} ثانية<input type="range" min={10} max={120} step={5} value={f.seconds} onChange={set("seconds")} className="w-full accent-gold" /></label>
      <label className="self-center"><input type="checkbox" checked={choir} onChange={(e) => setChoir(e.target.checked)} /> أداء جماعي</label>
    </div>
    <input className="field" type="password" placeholder="كلمة مرور الاستوديو" value={f.passcode} onChange={set("passcode")} />
    <button className="btn w-full" disabled={busy} onClick={generate}>{busy ? "يجري التوليد..." : "ولّد المقطع"}</button>
    {error && <p role="alert" className="text-red-300">{error}</p>}
    {url && <div className="glass space-y-3"><audio controls src={url} className="w-full" /><a className="btn" href={url} download="watar.mp3">نزّل المقطع</a></div>}
  </main>);
}
