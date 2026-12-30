"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import WaveSurfer from "wavesurfer.js";
import Regions from "wavesurfer.js/dist/plugins/regions.esm.js";
import { join, noFx, render, slice, wav, type Fx } from "@/lib/audio";
import { supabase } from "@/lib/supabase";

const sliders: [keyof Fx, string, number, number, number][] = [
  ["volume", "مستوى الصوت", 0, 2, 0.05], ["reverb", "الصدى", 0, 1, 0.05], ["delay", "التأخير", 0, 1, 0.05],
  ["speed", "السرعة (تغيّر الطبقة أيضاً)", 0.5, 1.5, 0.05], ["low", "الترددات المنخفضة", -12, 12, 1], ["mid", "المتوسطة", -12, 12, 1], ["high", "العالية", -12, 12, 1],
];

export default function Editor() {
  const box = useRef<HTMLDivElement>(null);
  const ws = useRef<WaveSurfer | null>(null);
  const regions = useRef<ReturnType<typeof Regions.create> | null>(null);
  const [buf, setBuf] = useState<AudioBuffer | null>(null);
  const [history, setHistory] = useState<AudioBuffer[]>([]);
  const [fx, setFx] = useState<Fx>(noFx);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const plugin = Regions.create();
    const w = WaveSurfer.create({ container: box.current!, waveColor: "#8a6235", progressColor: "#d8b46a", height: 110, plugins: [plugin] });
    plugin.enableDragSelection({ color: "rgba(216,180,106,.25)" });
    plugin.on("region-created", (r) => plugin.getRegions().forEach((o) => o !== r && o.remove()));
    ws.current = w; regions.current = plugin;
    const id = new URLSearchParams(location.search).get("track");
    if (id && supabase) (async () => {
      const { data } = await supabase.from("tracks").select("path").eq("id", id).single();
      const file = data && (await supabase.storage.from("tracks").download(data.path)).data;
      if (file) add(file); else setMsg("تعذّر فتح المقطع. سجّل الدخول من المكتبة.");
    })();
    return () => w.destroy();
  }, []);

  useEffect(() => { if (buf) ws.current?.loadBlob(wav(buf)).catch(() => {}); regions.current?.clearRegions(); }, [buf]);

  async function add(file?: Blob) {
    if (!file) return;
    const ctx = new AudioContext({ sampleRate: 44100 });
    try {
      const next = await ctx.decodeAudioData(await file.arrayBuffer());
      setBuf((old) => { if (old) setHistory((h) => [...h, old]); return old ? join([old, next]) : next; });
    } catch { setMsg("تعذّرت قراءة الملف."); }
    ctx.close();
  }
  const change = (next: AudioBuffer) => { setHistory((h) => [...h.slice(-9), buf!]); setBuf(next); setMsg(""); };
  const region = () => regions.current?.getRegions()[0];
  function cut(keep: boolean) {
    const r = region();
    if (!buf || !r) return setMsg("اسحب على الموجة لتحديد جزء أولاً.");
    change(keep ? slice(buf, r.start, r.end) : join([slice(buf, 0, r.start), slice(buf, r.end, buf.duration)]));
  }
  function save(b: AudioBuffer, name: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(wav(b)); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function split() {
    const t = ws.current?.getCurrentTime() ?? 0;
    if (!buf || t <= 0 || t >= buf.duration) return setMsg("ضع المؤشر داخل المقطع أولاً.");
    save(slice(buf, t, buf.duration), "watar-part2.wav");
    change(slice(buf, 0, t));
    setMsg("نُزّل الجزء الثاني، وبقي الأول في المحرر.");
  }
  async function apply(download: boolean) {
    if (!buf) return;
    setMsg("يجري تجهيز الصوت...");
    const out = await render(buf, fx);
    if (download) { save(out, "watar-edit.wav"); setMsg(""); }
    else { await ws.current!.loadBlob(wav(out)); ws.current!.play(); setMsg("هذه معاينة. عدّل ثم عاين من جديد أو صدّر."); }
  }

  return (<main className="space-y-4">
    <Link href="/" className="text-gold">الرئيسية</Link>
    <h1 className="text-4xl">المحرر الصوتي</h1>
    <label className="glass block">افتح ملفاً، أو أضف آخر لدمجه في النهاية
      <input type="file" accept="audio/*" className="field mt-3" onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} /></label>
    <div className="glass" dir="ltr"><div ref={box} /></div>
    <div className="flex flex-wrap gap-2">
      <button className="btn" onClick={() => ws.current?.playPause()} disabled={!buf}>تشغيل / إيقاف</button>
      <button className="btn" onClick={() => cut(true)} disabled={!buf}>أبقِ المحدد</button>
      <button className="btn" onClick={() => cut(false)} disabled={!buf}>احذف المحدد</button>
      <button className="btn" onClick={split} disabled={!buf}>قسّم عند المؤشر</button>
      <button className="btn" onClick={() => { setBuf(history.at(-1)!); setHistory((h) => h.slice(0, -1)); }} disabled={!history.length}>تراجع</button>
    </div>
    <div className="glass grid sm:grid-cols-2 gap-3">{sliders.map(([k, label, min, max, step]) => <label key={k}>{label}: {fx[k]}
      <input type="range" className="w-full accent-gold" min={min} max={max} step={step} value={fx[k]} onChange={(e) => setFx({ ...fx, [k]: Number(e.target.value) })} /></label>)}</div>
    <div className="flex gap-2"><button className="btn" onClick={() => apply(false)} disabled={!buf}>عاين</button><button className="btn" onClick={() => apply(true)} disabled={!buf}>صدّر WAV</button></div>
    {msg && <p role="status">{msg}</p>}
  </main>);
}
