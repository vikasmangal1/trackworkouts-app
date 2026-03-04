import { NextRequest, NextResponse } from "next/server";
import { getAnthropicClient } from "@/lib/ai";
import { getCached, setCached } from "@/lib/ai-cache";

export const runtime = "nodejs";

// Parse results are deterministic — cache indefinitely within process lifetime
const PARSE_TTL_MS = 24 * 60 * 60 * 1000;

interface ParsedSet {
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  notes: string | null;
}

interface ParsedExercise {
  name: string;
  sets: ParsedSet[];
}

export async function POST(request: NextRequest) {
  const { text } = await request.json();

  if (!text?.trim()) {
    return NextResponse.json({ error: "text is required" }, { status: 400 });
  }

  const normalizedText = text.trim().toLowerCase();
  const cacheKey = `parse:${normalizedText}`;
  const cached = getCached(cacheKey);
  if (cached) {
    return NextResponse.json(JSON.parse(cached));
  }

  const anthropic = getAnthropicClient();

  const message = await anthropic.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 512,
    system: `You parse workout descriptions into structured JSON. Extract exercises and their sets.

Return ONLY a valid JSON object with this exact structure — no extra text:
{
  "exercises": [
    {
      "name": "Exercise Name (use common gym names, e.g. 'Push-Up', 'Bench Press')",
      "sets": [
        {
          "reps": number or null,
          "weightKg": number or null,
          "durationSec": number or null,
          "notes": string or null
        }
      ]
    }
  ]
}

Rules:
- If "4 sets of 10 reps" → expand to 4 set objects each with reps: 10
- If weight is given in lbs, convert to kg (divide by 2.205)
- Duration like "10 min" → durationSec: 600, "30 sec" → durationSec: 30
- Bodyweight with extra weight like "weighted pushups 10kg" → weightKg: 10
- Bodyweight no weight → weightKg: null
- Use null for any field not mentioned`,
    messages: [{ role: "user", content: text }],
  });

  const raw = message.content[0].type === "text" ? message.content[0].text : "";

  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON found");
    const parsed = JSON.parse(jsonMatch[0]) as { exercises: ParsedExercise[] };
    setCached(cacheKey, JSON.stringify(parsed), PARSE_TTL_MS);
    return NextResponse.json(parsed);
  } catch {
    return NextResponse.json(
      { error: "Failed to parse workout text" },
      { status: 422 }
    );
  }
}
