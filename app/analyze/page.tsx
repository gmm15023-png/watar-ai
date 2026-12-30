"use client";
import { useState } from "react";
import Link from "next/link";
import { analyze } from "@/lib/analyze";

export default function Analyze() {
  const [r, setR] = useState<ReturnType<typeof analyze> | null>(null);
  const [msg, setMsg] = useState("");

  async function open(file?: File) {
    if (!file) return;
    setR(null);
    if (file.size > 25e6) return setMsg("الملف أكبر من 25 ميغابايت.");
    setMsg("يجري التحليل...");
    const ctx = new AudioContext();
    try {
      const b = await ctx.decodeAudioData(await file.arrayBuffer());
      const mono = b.getChannelData(0).slice(0, b.sampleRate * 300);
      await new Promise((ok) => setTimeout(ok, 50));
      setR(analyze(mono, b.sampleRate)); setMsg("");
    } catch { setMsg("تعذّرت قراءة الملف. جرّب MP3 أو WAV."); }
    ctx.close();
  }

  const voice = !r?.pitch || r.pitch < 140 ? "deep male baritone" : r.pitch < 200 ? "warm male tenor" : "high clear male";
  const tempo = !r?.bpm || r.bpm < 80 ? "slow" : r.bpm < 115 ? "medium" : "fast";
  const echo = !r || r.decay < 0.25 ? "dry" : r.decay < 0.6 ? "subtle cinematic" : "large hall";
  const rows = r ? [
    ["طبقة الصوت", r.pitch ? `${r.pitch} هرتز` : "غير واضحة"],
    ["العمق", !r.pitch ? "—" : r.pitch < 140 ? "عميق" : r.pitch < 200 ? "متوسط" : "حاد"],
    ["الإيقاع", r.bpm ? `نحو ${r.bpm} نبضة/د` : "حر، بلا نبض واضح"],
    ["الانتقالات", r.jump < 0.6 ? "ممدودة وسلسة" : "متحركة"],
    ["تباين القوة", `${r.range} ديسيبل`],
    ["الوقفات", `${r.pauses}%`],
    ["الصدى (تقديري)", r.decay ? `${r.decay} ث` : "غير قابل للقياس"],
  ] : [];
  const q = r && new URLSearchParams({ voice, tempo, echo, seconds: String(Math.min(120, Math.max(10, Math.round(r.seconds / 5) * 5))),
    description: `${r.range > 15 ? "wide dynamic build from soft to powerful" : "steady even intensity"}, ${r.jump < 0.6 ? "long sustained smooth phrases" : "agile melodic turns"}` });

  return (<main className="space-y-4">
    <Link href="/" className="text-gold">الرئيسية</Link>
    <h1 className="text-4xl">الاستلهام من مقطع</h1>
    <label className="glass block">ارفع مقطعاً بصوت منفرد دون موسيقى لأدق نتيجة
      <input type="file" accept="audio/*" className="field mt-3" onChange={(e) => open(e.target.files?.[0])} /></label>
    <p className="text-sm opacity-70">يُحلَّل الملف على جهازك ولا يُرفع. تُستلهم الخصائص الفنية فقط، لا هوية الصوت.</p>
    {msg && <p role="status">{msg}</p>}
    {r && <>
      <div className="glass flex items-end gap-1 h-32" dir="ltr" aria-label="منحنى قوة الأداء">{r.curve.map((v, i) => <i key={i} className="flex-1 bg-gold rounded" style={{ height: `${v * 100}%` }} />)}</div>
      <dl className="grid grid-cols-2 gap-3">{rows.map(([k, v]) => <div key={k} className="glass"><dt className="text-sm opacity-70">{k}</dt><dd className="text-xl text-gold">{v}</dd></div>)}</dl>
      <Link className="btn" href={`/studio?${q}`}>أنشئ عملاً بهذه الخصائص</Link>
    </>}
  </main>);
}
