import { elevenlabs } from "@/lib/providers";
export const maxDuration = 300;
const fail = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const { ELEVENLABS_API_KEY: key, STUDIO_PASSCODE: pass } = process.env;
  if (!key || !pass) return fail("أضف ELEVENLABS_API_KEY و STUDIO_PASSCODE في إعدادات الخادم.", 503);
  const b = await req.json().catch(() => null);
  if (!b || b.passcode !== pass) return fail("كلمة المرور غير صحيحة.", 401);
  const text = (v: unknown, n: number) => String(v ?? "").slice(0, n);
  const r = {
    description: text(b.description, 1500), lyrics: text(b.lyrics, 2000), voice: text(b.voice, 60),
    mood: text(b.mood, 60), tempo: text(b.tempo, 30), echo: text(b.echo, 30), choir: !!b.choir,
    dialect: text(b.dialect, 40) || "Classical Arabic (Fusha)",
    seconds: Math.min(120, Math.max(10, Number(b.seconds) || 30)),
  };
  if (!r.description && !r.lyrics) return fail("اكتب وصفاً أو كلمات أولاً.", 400);
  try {
    const res = await elevenlabs.generate(r);
    if (!res.ok) {
      console.error(res.status, await res.text());
      return fail(`فشل التوليد (رمز ${res.status}). تحقق من المفتاح والرصيد ثم أعد المحاولة.`, 502);
    }
    return new Response(await res.arrayBuffer(), { headers: { "Content-Type": "audio/mpeg" } });
  } catch {
    return fail("تعذّر الاتصال بخدمة التوليد. أعد المحاولة.", 502);
  }
}
