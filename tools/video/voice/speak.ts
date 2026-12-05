import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const TTS_MODEL = "gemini-3.8-flash-tts";
const INTERACTIONS_URL = "https://generativelanguage.googleapis.com/v1beta/interactions";
const RATE_LIMITED = 429;

export type Speech = { text: string; voice: string; style?: string };

type Interaction = {
  steps?: { type?: string; content?: { type?: string; data?: string }[] }[];
  error?: { message?: string };
};

export async function speak(speech: Speech, outFile: string): Promise<void> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is missing; run with --env-file=../../.env");

  const response = await fetch(INTERACTIONS_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      model: TTS_MODEL,
      input: [
        {
          type: "user_input",
          content: [
            {
              type: "text",
              text: speech.text,
              annotations: speech.style ? [{ type: "speech_metadata", style: speech.style }] : [],
            },
          ],
        },
      ],
      response_format: { type: "audio" },
      generation_config: { speech_config: [{ voice: speech.voice }] },
    }),
  });
  const body = (await response.json()) as Interaction;
  if (response.status === RATE_LIMITED) {
    const waitS = Number(/retry in (\d+)/.exec(body.error?.message ?? "")?.[1] ?? 30) + 1;
    await Bun.sleep(waitS * 1000);
    return speak(speech, outFile);
  }
  if (!response.ok) throw new Error(`Gemini ${response.status}: ${body.error?.message}`);

  const audio = body.steps?.flatMap((step) => step.content ?? []).find((part) => part.data);
  if (!audio?.data) throw new Error(`No audio in reply: ${JSON.stringify(body).slice(0, 400)}`);

  await mkdir(dirname(outFile), { recursive: true });
  await Bun.write(outFile, Buffer.from(audio.data, "base64"));
}
