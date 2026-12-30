// تحليل تقديري يجري كله داخل المتصفح
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const db = (x: number) => 20 * Math.log10(x + 1e-9);

function pitchOf(x: Float32Array, sr: number) {
  const min = Math.floor(sr / 500), max = Math.ceil(sr / 70), n = x.length - max;
  const c: number[] = [];
  for (let lag = min; lag <= max; lag++) {
    let s = 0, a = 0, b = 0;
    for (let i = 0; i < n; i++) { s += x[i] * x[i + lag]; a += x[i] ** 2; b += x[i + lag] ** 2; }
    c.push(s / (Math.sqrt(a * b) + 1e-9));
  }
  const best = Math.max(...c);
  if (best < 0.6) return 0;
  let i = c.findIndex((v) => v > best * 0.9);
  while (c[i + 1] > c[i]) i++;
  return sr / (i + min);
}

export function analyze(data: Float32Array, rate: number) {
  const step = Math.max(1, Math.round(rate / 11025)), sr = rate / step;
  const x = new Float32Array(Math.floor(data.length / step));
  for (let i = 0; i < x.length; i++) { let s = 0; for (let j = 0; j < step; j++) s += data[i * step + j]; x[i] = s / step; }
  const hop = Math.round(sr / 50), env: number[] = [];
  for (let i = 0; i + hop <= x.length; i += hop) { let s = 0; for (let j = 0; j < hop; j++) s += x[i + j] ** 2; env.push(Math.sqrt(s / hop)); }
  const peak = env.reduce((a, b) => Math.max(a, b), 1e-9), gate = peak * 0.08;

  const pitches: number[] = [];
  for (let i = 0; i + 1024 <= x.length; i += Math.max(1024, Math.floor(x.length / 300))) {
    const f = x.subarray(i, i + 1024);
    if (Math.sqrt(f.reduce((a, v) => a + v * v, 0) / f.length) > gate) { const p = pitchOf(f, sr); if (p) pitches.push(p); }
  }
  const pitch = median(pitches);
  const jumps = pitches.slice(1).map((p, i) => Math.abs(12 * Math.log2(p / pitches[i])));

  // الإيقاع: الارتباط الذاتي لبدايات المقاطع (50 إطاراً في الثانية)
  const onset = env.map((v, i) => Math.max(0, v - (env[i - 1] ?? v)));
  const avg = onset.reduce((a, b) => a + b, 0) / (onset.length || 1);
  const o = onset.map((v) => v - avg), power = o.reduce((a, v) => a + v * v, 0) + 1e-9;
  let bpm = 0, confidence = 0;
  for (let lag = 17; lag <= 60 && lag < o.length; lag++) {
    let s = 0; for (let i = lag; i < o.length; i++) s += o[i] * (o[i - lag] + (o[i - lag - 1] ?? 0) * 0.5 + (o[i - lag + 1] ?? 0) * 0.5);
    if (s / power > confidence) { confidence = s / power; bpm = Math.round(3000 / lag); }
  }

  // الصدى: زمن هبوط المستوى 20 ديسيبل بعد نهايات العبارات (تقديري جداً)
  const tails: number[] = [];
  for (let i = 1; i < env.length; i++) if (env[i - 1] > peak * 0.3 && env[i] < env[i - 1]) {
    let j = i; while (j < env.length && env[j] <= env[j - 1] * 1.05 && db(env[i - 1]) - db(env[j]) < 20) j++;
    if (j < env.length && db(env[i - 1]) - db(env[j]) >= 20) { tails.push((j - i + 1) / 50); i = j; }
  }

  const loud = env.filter((v) => v > gate).map(db).sort((a, b) => a - b);
  const at = (q: number) => loud[Math.floor(q * (loud.length - 1))] ?? 0;
  return {
    seconds: data.length / rate,
    pitch: Math.round(pitch),
    bpm: confidence > 0.2 ? bpm : 0,
    jump: Number(median(jumps).toFixed(1)),
    range: Math.round(at(0.95) - at(0.1)),
    pauses: Math.round((100 * env.filter((v) => v <= gate).length) / (env.length || 1)),
    decay: Number(median(tails).toFixed(2)),
    curve: Array.from({ length: 48 }, (_, i) => Math.max(0, ...env.slice(Math.floor((i * env.length) / 48), Math.floor(((i + 1) * env.length) / 48))) / peak),
  };
}
