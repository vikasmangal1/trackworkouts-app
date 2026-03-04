import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { toUtcDate, todayISO, fromUtcDate } from "@/lib/workout-utils";
import { SessionList } from "@/components/log/session-list";
import { DateNav } from "@/components/log/date-nav";
import type { WorkoutSessionDTO, ExerciseDTO } from "@/lib/types";

interface Props {
  params: Promise<{ date?: string[] }>;
}

export default async function LogPage({ params }: Props) {
  const { date: dateParts } = await params;
  const dateStr = dateParts?.[0] ?? todayISO();

  const isValidDate = /^\d{4}-\d{2}-\d{2}$/.test(dateStr);
  const date = isValidDate ? dateStr : todayISO();

  const [rawSessions, rawExercises] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { date: toUtcDate(date) },
      include: {
        sets: {
          include: { exercise: true },
          orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.exercise.findMany({
      orderBy: [{ isCustom: "asc" }, { category: "asc" }, { name: "asc" }],
    }),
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
        category: set.exercise.category as ExerciseDTO["category"],
        equipment: set.exercise.equipment as ExerciseDTO["equipment"],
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

  const exercises: ExerciseDTO[] = rawExercises.map((e) => ({
    id: e.id,
    name: e.name,
    category: e.category as ExerciseDTO["category"],
    equipment: e.equipment as ExerciseDTO["equipment"],
    isCustom: e.isCustom,
  }));

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/">
          <ChevronLeft className="size-5 text-muted-foreground hover:text-foreground" />
        </Link>
        <div className="flex-1">
          <h1 className="text-xl font-bold tracking-tight">Log Workout</h1>
        </div>
        <DateNav date={date} />
      </div>

      <SessionList date={date} initialSessions={sessions} exercises={exercises} />
    </div>
  );
}
