import Anthropic from "@anthropic-ai/sdk";
import type { UserProfileDTO, WorkoutSessionDTO, CoachQueryType } from "./types";

let client: Anthropic | null = null;

export function getAnthropicClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }
  return client;
}

export function buildSystemPrompt(profile: UserProfileDTO | null): string {
  const goalLabels: Record<string, string> = {
    general_fitness: "General Fitness",
    muscle_gain: "Muscle Gain",
    fat_loss: "Fat Loss",
    endurance: "Endurance",
    strength: "Strength",
  };

  return `You are an expert personal trainer and sports coach. Give crisp, direct, professional advice — no fluff, no filler.

Rules:
- Max 3-4 bullet points or 2-3 short sentences per response
- Lead with the most important point
- Be specific and data-driven where possible
- No preamble, no "Great work!", no summary at the end
- Use markdown: **bold** for key numbers/actions, bullets for lists

User: ${profile?.name ?? "Athlete"} | Goal: ${goalLabels[profile?.goal ?? "general_fitness"] ?? "General Fitness"}${profile?.weightKg ? ` | ${profile.weightKg}kg` : ""}${profile?.age ? ` | ${profile.age}y` : ""}`;
}

export function buildWorkoutContext(sessions: WorkoutSessionDTO[]): string {
  if (sessions.length === 0) {
    return "No workout history available yet. Provide general advice appropriate for someone starting out.";
  }

  return sessions
    .slice(0, 14)
    .map((session) => {
      const byExercise = session.sets.reduce<
        Record<string, typeof session.sets>
      >((acc, set) => {
        const name = set.exercise.name;
        if (!acc[name]) acc[name] = [];
        acc[name].push(set);
        return acc;
      }, {});

      const exerciseSummary = Object.entries(byExercise)
        .map(([name, sets]) => {
          const maxWeight = Math.max(...sets.map((s) => s.weightKg ?? 0));
          const totalReps = sets.reduce((sum, s) => sum + (s.reps ?? 0), 0);
          const totalDurationSec = sets.reduce((sum, s) => sum + (s.durationSec ?? 0), 0);
          const avgRpe =
            sets.filter((s) => s.rpe).length > 0
              ? Math.round(
                  sets.reduce((sum, s) => sum + (s.rpe ?? 0), 0) /
                    sets.filter((s) => s.rpe).length
                )
              : null;
          const setNotes = sets
            .filter((s) => s.notes)
            .map((s) => `set ${s.setNumber}: "${s.notes}"`)
            .join(", ");
          const durationStr = totalDurationSec > 0 ? `, ${totalDurationSec}s total` : "";
          const repsStr = totalReps > 0 ? `, ${totalReps} total reps` : "";
          return `  - ${name}: ${sets.length} sets, max ${maxWeight}kg${repsStr}${durationStr}${avgRpe ? `, avg RPE ${avgRpe}` : ""}${setNotes ? ` [notes — ${setNotes}]` : ""}`;
        })
        .join("\n");

      const sessionNoteStr = session.notes ? `\n  Session note: "${session.notes}"` : "";
      return `${session.date}:\n${exerciseSummary}${sessionNoteStr}`;
    })
    .join("\n\n");
}

export function buildUserMessage(
  queryType: CoachQueryType,
  workoutContext: string,
  exerciseName?: string,
  customQuestion?: string,
  priorExchange?: { question: string; answer: string }
): string {
  const contextBlock = `Recent workout history (last 2 weeks):\n${workoutContext}`;

  if (priorExchange) {
    return `${contextBlock}\n\nPrevious exchange:\nQ: ${priorExchange.question}\nA: ${priorExchange.answer}\n\nFollow-up: ${customQuestion ?? "Anything to add?"}`;
  }

  switch (queryType) {
    case "progressive_overload":
      return `${contextBlock}\n\nProgressive overload${exerciseName ? ` for ${exerciseName}` : ""}. Is my progression on track? What should I change next session? Be specific with numbers.`;
    case "rest_recommendation":
      return `${contextBlock}\n\nShould I rest today or train? What's the key reason based on my recent load?`;
    case "nutrition_tips":
      return `${contextBlock}\n\nTop 2-3 nutrition actions for my current training pattern. Be specific.`;
    case "general":
      return `${contextBlock}\n\n${customQuestion ?? "What's the single most important coaching point from my recent training?"}`;
  }
}
