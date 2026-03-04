"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WorkoutForm } from "./workout-form";
import type { WorkoutSessionDTO, ExerciseDTO } from "@/lib/types";

interface SessionListProps {
  date: string;
  initialSessions: WorkoutSessionDTO[];
  exercises: ExerciseDTO[];
}

const SESSION_COLORS = [
  "border-l-blue-400",
  "border-l-emerald-400",
  "border-l-amber-400",
  "border-l-violet-400",
] as const;

export function SessionList({ date, initialSessions, exercises }: SessionListProps) {
  const router = useRouter();
  const [showNew, setShowNew] = useState(initialSessions.length === 0);
  const [localExercises, setLocalExercises] = useState<ExerciseDTO[]>(exercises);

  const handleDone = () => {
    setShowNew(false);
    router.refresh();
  };

  const newColorIdx = initialSessions.length % SESSION_COLORS.length;

  return (
    <div className="space-y-4">
      {initialSessions.map((session, idx) => (
        <div
          key={session.id}
          className={`rounded-xl border border-l-4 bg-card p-4 ${SESSION_COLORS[idx % SESSION_COLORS.length]}`}
        >
          <WorkoutForm
            date={date}
            exercises={localExercises}
            existingSession={session}
            onExercisesChange={setLocalExercises}
            onDone={handleDone}
          />
        </div>
      ))}

      {showNew && (
        <div className={`rounded-xl border border-l-4 bg-card p-4 ${SESSION_COLORS[newColorIdx]}`}>
          <WorkoutForm
            date={date}
            exercises={localExercises}
            existingSession={null}
            onExercisesChange={setLocalExercises}
            onDone={handleDone}
          />
        </div>
      )}

      {!showNew && (
        <Button
          variant="ghost"
          className="w-full gap-2 border border-dashed text-muted-foreground hover:text-foreground"
          onClick={() => setShowNew(true)}
          type="button"
        >
          <Layers className="size-4" />
          Add Another Session
        </Button>
      )}
    </div>
  );
}
