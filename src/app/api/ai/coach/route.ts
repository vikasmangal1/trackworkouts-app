import { NextRequest } from "next/server";
import {
  getAnthropicClient,
  buildSystemPrompt,
  buildWorkoutContext,
  buildUserMessage,
} from "@/lib/ai";
import { prisma } from "@/lib/prisma";
import { fromUtcDate } from "@/lib/workout-utils";
import { getCached, setCached, todayCacheKey } from "@/lib/ai-cache";
import { subDays } from "date-fns";
import type { CoachRequest, WorkoutSessionDTO } from "@/lib/types";

export const runtime = "nodejs";

// Cache coach responses for 10 minutes — same question on same day reuses the result
const COACH_TTL_MS = 10 * 60 * 1000;

export async function POST(request: NextRequest) {
  const body = (await request.json()) as CoachRequest;

  if (!body.queryType) {
    return new Response(JSON.stringify({ error: "queryType is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  // Follow-ups are unique conversations — skip cache
  const isFollowUp = !!body.priorExchange;
  const cacheKey = `coach:${body.queryType}:${body.customQuestion ?? ""}:${body.exerciseId ?? ""}:${todayCacheKey()}`;
  if (!isFollowUp) {
    const cached = getCached(cacheKey);
    if (cached) {
      return new Response(cached, {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
  }

  const twoWeeksAgo = subDays(new Date(), 14);

  const [rawSessions, profile, exercise] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { date: { gte: twoWeeksAgo } },
      include: {
        sets: {
          include: { exercise: true },
          orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
        },
      },
      orderBy: { date: "desc" },
    }),
    prisma.userProfile.findFirst(),
    body.exerciseId
      ? prisma.exercise.findUnique({ where: { id: body.exerciseId } })
      : null,
  ]);

  const sessions: WorkoutSessionDTO[] = rawSessions.map((s) => ({
    id: s.id,
    date: fromUtcDate(s.date),
    name: s.name,
    notes: s.notes,
    sets: s.sets.map((set) => ({
      id: set.id,
      sessionId: set.sessionId,
      exerciseId: set.exerciseId,
      exercise: {
        id: set.exercise.id,
        name: set.exercise.name,
        category: set.exercise.category as WorkoutSessionDTO["sets"][0]["exercise"]["category"],
        equipment: set.exercise.equipment as WorkoutSessionDTO["sets"][0]["exercise"]["equipment"],
        isCustom: set.exercise.isCustom,
      },
      setNumber: set.setNumber,
      reps: set.reps,
      weightKg: set.weightKg,
      durationSec: set.durationSec,
      notes: set.notes,
      rpe: set.rpe,
    })),
  }));

  const profileDTO: Parameters<typeof buildSystemPrompt>[0] = profile
    ? {
        id: profile.id,
        name: profile.name,
        age: profile.age,
        weightKg: profile.weightKg,
        heightCm: profile.heightCm,
        goal: profile.goal as import("@/lib/types").UserGoal,
      }
    : null;

  const workoutContext = buildWorkoutContext(sessions);
  const userMessage = buildUserMessage(
    body.queryType,
    workoutContext,
    exercise?.name,
    body.customQuestion,
    body.priorExchange
  );

  const anthropic = getAnthropicClient();

  const stream = new ReadableStream({
    async start(controller) {
      let fullText = "";
      try {
        const anthropicStream = anthropic.messages.stream({
          model: "claude-sonnet-4-6",
          max_tokens: 400,
          system: buildSystemPrompt(profileDTO),
          messages: [{ role: "user", content: userMessage }],
        });

        for await (const chunk of anthropicStream) {
          if (
            chunk.type === "content_block_delta" &&
            chunk.delta.type === "text_delta"
          ) {
            fullText += chunk.delta.text;
            controller.enqueue(new TextEncoder().encode(chunk.delta.text));
          }
        }

        // Cache only non-follow-up responses
        if (fullText && !isFollowUp) setCached(cacheKey, fullText, COACH_TTL_MS);

        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
