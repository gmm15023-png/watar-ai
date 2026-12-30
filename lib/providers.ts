// طبقة المحركات: أضف مزوداً جديداً بتنفيذ الواجهة نفسها
export type Request_ = { description: string; lyrics: string; voice: string; mood: string; tempo: string; choir: boolean; echo: string; dialect: string; seconds: number };
export interface Provider { generate(r: Request_): Promise<Response> }

export function buildPrompt(r: Request_) {
  return [
    "Arabic nasheed, strictly a cappella: human voices only, no musical instruments, no drums.",
    `Voice: ${r.voice}. ${r.choir ? "Male choir." : "Solo performer."} Mood: ${r.mood}. Tempo: ${r.tempo}. Reverb: ${r.echo}.`,
    r.description && `Vision: ${r.description}`,
    r.lyrics ? `Sing exactly these Arabic lyrics:\n${r.lyrics}` : "No words, only expressive vocalising.",
  ].filter(Boolean).join("\n");
}

// خطة مقاطع: تُرسل الكلمات حرفياً سطراً سطراً، منفصلة عن تعليمات الأسلوب
export function buildPlan(r: Request_) {
  const lines = r.lyrics.split("\n").map((l) => l.trim()).filter(Boolean);
  const total = r.seconds * 1000;
  const count = Math.min(Math.ceil(lines.length / 4), Math.floor(total / 3000), 30);
  const groups = Array.from({ length: count }, (_, i) =>
    lines.slice(Math.floor((i * lines.length) / count), Math.floor(((i + 1) * lines.length) / count)));
  const words = (g: string[]) => g.join(" ").split(/\s+/).length;
  const all = words(lines);
  const styles = [
    "Arabic nasheed", "a cappella, human voices only",
    `sung in ${r.dialect} with precise Arabic articulation`,
    "clear makharij, accurate long vowels and emphatic consonants",
    `${r.voice} voice`, r.choir ? "male choir" : "solo singer", r.mood, `${r.tempo} tempo`, `${r.echo} reverb`,
    r.description.slice(0, 200),
  ].filter(Boolean);
  return {
    chunks: groups.map((g, i) => ({
      text: `[Verse ${i + 1}]\n${g.join("\n")}`,
      duration_ms: 3000 + Math.floor(((total - 3000 * count) * words(g)) / all),
      positive_styles: styles,
      negative_styles: ["musical instruments", "drums", "mumbled words", "non-Arabic accent", "added words"],
      context_adherence: "high",
    })),
  };
}

export const elevenlabs: Provider = {
  generate: (r) => fetch("https://api.elevenlabs.io/v1/music", {
    method: "POST",
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({
      model_id: "music_v2_5",
      ...(r.lyrics.trim() ? { composition_plan: buildPlan(r) } : { prompt: buildPrompt(r), music_length_ms: r.seconds * 1000 }),
    }),
  }),
};
