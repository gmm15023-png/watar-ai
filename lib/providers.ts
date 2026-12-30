// طبقة المحركات: أضف مزوداً جديداً بتنفيذ الواجهة نفسها
export type Request_ = { description: string; lyrics: string; voice: string; mood: string; tempo: string; choir: boolean; echo: string; seconds: number };
export interface Provider { generate(r: Request_): Promise<Response> }

export function buildPrompt(r: Request_) {
  return [
    "Arabic nasheed, strictly a cappella: human voices only, no musical instruments, no drums.",
    `Voice: ${r.voice}. ${r.choir ? "Male choir." : "Solo performer."} Mood: ${r.mood}. Tempo: ${r.tempo}. Reverb: ${r.echo}.`,
    r.description && `Vision: ${r.description}`,
    r.lyrics ? `Sing exactly these Arabic lyrics:\n${r.lyrics}` : "No words, only expressive vocalising.",
  ].filter(Boolean).join("\n");
}

export const elevenlabs: Provider = {
  generate: (r) => fetch("https://api.elevenlabs.io/v1/music", {
    method: "POST",
    headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY!, "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: buildPrompt(r), music_length_ms: r.seconds * 1000, model_id: "music_v2" }),
  }),
};
