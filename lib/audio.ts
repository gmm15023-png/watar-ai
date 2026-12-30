export type Fx = { volume: number; reverb: number; delay: number; speed: number; low: number; mid: number; high: number };
export const noFx: Fx = { volume: 1, reverb: 0, delay: 0, speed: 1, low: 0, mid: 0, high: 0 };
const make = (channels: number, length: number, rate: number) => new AudioBuffer({ numberOfChannels: channels, length: Math.max(1, length), sampleRate: rate });

export function slice(b: AudioBuffer, from: number, to: number) {
  const a = Math.floor(from * b.sampleRate), z = Math.min(b.length, Math.floor(to * b.sampleRate));
  const out = make(b.numberOfChannels, z - a, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) out.copyToChannel(b.getChannelData(c).slice(a, z), c);
  return out;
}
export function join(parts: AudioBuffer[]) {
  const out = make(Math.max(...parts.map((p) => p.numberOfChannels)), parts.reduce((n, p) => n + p.length, 0), parts[0].sampleRate);
  let at = 0;
  for (const p of parts) {
    for (let c = 0; c < out.numberOfChannels; c++) out.copyToChannel(p.getChannelData(Math.min(c, p.numberOfChannels - 1)), c, at);
    at += p.length;
  }
  return out;
}
export async function render(b: AudioBuffer, fx: Fx) {
  const tail = (fx.reverb ? 2 : 0) + (fx.delay ? 1.5 : 0);
  const ctx = new OfflineAudioContext(2, Math.ceil((b.duration / fx.speed + tail) * b.sampleRate), b.sampleRate);
  const src = new AudioBufferSourceNode(ctx, { buffer: b, playbackRate: fx.speed });
  const eq = ([["lowshelf", 200, fx.low], ["peaking", 1200, fx.mid], ["highshelf", 5000, fx.high]] as const)
    .map(([type, frequency, gain]) => new BiquadFilterNode(ctx, { type, frequency, gain }));
  src.connect(eq[0]).connect(eq[1]).connect(eq[2]);
  const out = new GainNode(ctx, { gain: fx.volume });
  const limit = new DynamicsCompressorNode(ctx, { threshold: -3, ratio: 20, knee: 0, attack: 0.003 });
  eq[2].connect(out); out.connect(limit).connect(ctx.destination);
  if (fx.reverb) {
    const ir = make(2, 2 * b.sampleRate, b.sampleRate);
    for (let c = 0; c < 2; c++) ir.getChannelData(c).forEach((_, i, d) => (d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3));
    eq[2].connect(new ConvolverNode(ctx, { buffer: ir })).connect(new GainNode(ctx, { gain: fx.reverb })).connect(out);
  }
  if (fx.delay) {
    const d = new DelayNode(ctx, { delayTime: 0.3 }), back = new GainNode(ctx, { gain: 0.35 });
    eq[2].connect(d); d.connect(back).connect(d);
    d.connect(new GainNode(ctx, { gain: fx.delay })).connect(out);
  }
  src.start();
  return ctx.startRendering();
}
export function wav(b: AudioBuffer) {
  const ch = b.numberOfChannels, size = b.length * ch * 2, v = new DataView(new ArrayBuffer(44 + size));
  const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); v.setUint32(4, 36 + size, true); text(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
  v.setUint16(22, ch, true); v.setUint32(24, b.sampleRate, true); v.setUint32(28, b.sampleRate * ch * 2, true);
  v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); text(36, "data"); v.setUint32(40, size, true);
  const data = Array.from({ length: ch }, (_, c) => b.getChannelData(c));
  for (let i = 0, at = 44; i < b.length; i++) for (let c = 0; c < ch; c++, at += 2) v.setInt16(at, Math.max(-1, Math.min(1, data[c][i])) * 32767, true);
  return new Blob([v.buffer], { type: "audio/wav" });
}
