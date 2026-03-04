"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Save, Trash2, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ExercisePicker } from "./exercise-picker";
import { ExerciseBlock, type ExerciseBlockData } from "./exercise-block";
import type { ExerciseDTO, WorkoutSessionDTO } from "@/lib/types";

// Convert a set's structured DB fields to a human-readable string
function formatSetForDisplay(s: {
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  notes: string | null;
}): string {
  if (s.notes) return s.notes;
  const parts: string[] = [];
  if (s.weightKg != null) parts.push(`${s.weightKg}kg`);
  if (s.reps != null) parts.push(s.weightKg != null ? `× ${s.reps}` : `${s.reps} reps`);
  if (s.durationSec != null) {
    const mins = Math.floor(s.durationSec / 60);
    const secs = s.durationSec % 60;
    if (mins > 0) parts.push(`${mins} min${secs > 0 ? ` ${secs}s` : ""}`);
    else parts.push(`${s.durationSec}s`);
  }
  return parts.join(" ");
}

// Parse free-form text into structured DB fields (best-effort)
function parseSetText(text: string): {
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
} {
  const t = text.trim().toLowerCase();

  const weightReps = t.match(/(\d+(?:\.\d+)?)\s*kg?\s*[x×]\s*(\d+)/);
  if (weightReps) {
    return { weightKg: Number(weightReps[1]), reps: Number(weightReps[2]), durationSec: null };
  }

  const repsWeight = t.match(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*kg/);
  if (repsWeight) {
    return { reps: Number(repsWeight[1]), weightKg: Number(repsWeight[2]), durationSec: null };
  }

  const repsOnly = t.match(/^(\d+)\s*reps?$/);
  if (repsOnly) return { reps: Number(repsOnly[1]), weightKg: null, durationSec: null };

  const minsMatch = t.match(/(\d+(?:\.\d+)?)\s*min/);
  if (minsMatch) {
    return { durationSec: Math.round(Number(minsMatch[1]) * 60), reps: null, weightKg: null };
  }

  const secsMatch = t.match(/(\d+)\s*s(?:ec)?/);
  if (secsMatch) return { durationSec: Number(secsMatch[1]), reps: null, weightKg: null };

  return { reps: null, weightKg: null, durationSec: null };
}

interface WorkoutFormProps {
  date: string;
  exercises: ExerciseDTO[];
  existingSession?: WorkoutSessionDTO | null;
  onExercisesChange?: (exercises: ExerciseDTO[]) => void;
  onDone?: () => void;
}

export function WorkoutForm({
  date,
  exercises: initialExercises,
  existingSession,
  onExercisesChange,
  onDone,
}: WorkoutFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(existingSession?.id ?? null);
  const [sessionName, setSessionName] = useState(existingSession?.name ?? "");
  const [sessionNotes, setSessionNotes] = useState(existingSession?.notes ?? "");
  const [exercises, setExercises] = useState<ExerciseDTO[]>(initialExercises);
  const [quickText, setQuickText] = useState("");
  const [blocks, setBlocks] = useState<ExerciseBlockData[]>(() => {
    if (!existingSession) return [];
    // Group sets by exercise, join all set descriptions into one text per exercise
    const byExercise = existingSession.sets.reduce<Record<string, typeof existingSession.sets>>(
      (acc, s) => {
        if (!acc[s.exerciseId]) acc[s.exerciseId] = [];
        acc[s.exerciseId].push(s);
        return acc;
      },
      {}
    );
    return Object.entries(byExercise).map(([, sets]) => ({
      exercise: sets[0].exercise,
      text: sets.map((s) => formatSetForDisplay(s)).filter(Boolean).join(", "),
    }));
  });

  const updateExercises = useCallback(
    (updated: ExerciseDTO[]) => {
      setExercises(updated);
      onExercisesChange?.(updated);
    },
    [onExercisesChange]
  );

  const addExercise = useCallback(
    (exercise: ExerciseDTO) => {
      if (blocks.some((b) => b.exercise.id === exercise.id)) {
        toast.info(`${exercise.name} is already in this workout`);
        return;
      }
      setBlocks((prev) => [...prev, { exercise, text: "" }]);
    },
    [blocks]
  );

  const handleNewExercise = useCallback(
    (exercise: ExerciseDTO) => {
      updateExercises([...exercises, exercise]);
      addExercise(exercise);
    },
    [exercises, addExercise, updateExercises]
  );

  const handleQuickParse = async () => {
    if (!quickText.trim()) return;
    setParsing(true);
    try {
      const res = await fetch("/api/ai/parse-workout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: quickText }),
      });
      if (!res.ok) { toast.error("Couldn't parse workout text"); return; }
      const { exercises: parsed } = await res.json();
      if (!parsed?.length) { toast.error("No exercises found in that text"); return; }

      let addedCount = 0;
      for (const parsedEx of parsed) {
        let exercise = exercises.find(
          (e) => e.name.toLowerCase() === parsedEx.name.toLowerCase()
        ) ?? exercises.find((e) =>
          e.name.toLowerCase().includes(parsedEx.name.toLowerCase()) ||
          parsedEx.name.toLowerCase().includes(e.name.toLowerCase())
        );

        if (!exercise) {
          const createRes = await fetch("/api/exercises", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: parsedEx.name, category: "full_body", equipment: "other" }),
          });
          if (createRes.ok) {
            exercise = await createRes.json();
            updateExercises([...exercises, exercise!]);
          } else {
            toast.error(`Couldn't create "${parsedEx.name}"`);
            continue;
          }
        }

        // Join all parsed sets into a single text line
        const text = (parsedEx.sets as { reps: number | null; weightKg: number | null; durationSec: number | null; notes: string | null }[])
          .map((s) => formatSetForDisplay(s))
          .filter(Boolean)
          .join(", ");

        setBlocks((prev) => {
          const exists = prev.some((b) => b.exercise.id === exercise!.id);
          const newBlock: ExerciseBlockData = { exercise: exercise!, text };
          return exists
            ? prev.map((b) => (b.exercise.id === exercise!.id ? newBlock : b))
            : [...prev, newBlock];
        });
        addedCount++;
      }

      setQuickText("");
      if (addedCount > 0) toast.success(`Added ${addedCount} exercise${addedCount > 1 ? "s" : ""}`);
    } catch {
      toast.error("Failed to parse workout");
    } finally {
      setParsing(false);
    }
  };

  const getOrCreateSession = useCallback(async (): Promise<string | null> => {
    if (sessionId) return sessionId;
    const res = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, name: sessionName || null }),
    });
    if (!res.ok) return null;
    const { id } = await res.json();
    setSessionId(id);
    return id;
  }, [sessionId, date, sessionName]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const sid = await getOrCreateSession();
      if (!sid) { toast.error("Failed to create session"); return; }

      await fetch(`/api/sessions/${sid}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: sessionName || null, notes: sessionNotes || null }),
      });

      if (existingSession) {
        await Promise.all(
          existingSession.sets.map((s) => fetch(`/api/sets/${s.id}`, { method: "DELETE" }))
        );
      }

      for (const block of blocks) {
        if (!block.text.trim()) continue;
        const { reps, weightKg, durationSec } = parseSetText(block.text);
        await fetch(`/api/sessions/${sid}/sets`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            exerciseId: block.exercise.id,
            setNumber: 1,
            reps,
            weightKg,
            durationSec,
            notes: block.text,
            rpe: null,
          }),
        });
      }

      toast.success("Workout saved!");
      router.refresh();
      onDone?.();
    } catch {
      toast.error("Failed to save workout");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!sessionId) { onDone?.(); return; }
    setSaving(true);
    try {
      await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
      toast.success("Workout deleted");
      router.refresh();
      onDone?.();
    } catch {
      toast.error("Failed to delete workout");
    } finally {
      setSaving(false);
    }
  };

  const formId = sessionId ?? "new";

  return (
    <div className="space-y-4">
      {/* Session name */}
      <Input
        placeholder="Name this session (e.g. Morning Lift, Yoga, Swim...)"
        value={sessionName}
        onChange={(e) => setSessionName(e.target.value)}
        className="h-9 text-sm"
      />

      {/* Quick text input */}
      <div className="space-y-2">
        <Label htmlFor={`quick-text-${formId}`} className="text-sm text-muted-foreground">
          Quick add
        </Label>
        <div className="flex gap-2">
          <Textarea
            id={`quick-text-${formId}`}
            placeholder='e.g. "bench press 80kg 4x8" or "plank 3 sets 60 seconds"'
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            className="resize-none text-sm"
            rows={2}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleQuickParse();
            }}
          />
          <Button
            variant="outline"
            className="shrink-0 gap-1.5 self-end"
            onClick={handleQuickParse}
            disabled={parsing || !quickText.trim()}
            type="button"
          >
            {parsing ? <Loader2 className="size-3.5 animate-spin" /> : <Sparkles className="size-3.5" />}
            {parsing ? "" : "Add"}
          </Button>
        </div>
      </div>

      <Separator />

      {/* Exercise list */}
      {blocks.length > 0 && (
        <div className="space-y-3">
          {blocks.map((block, i) => (
            <ExerciseBlock
              key={`${block.exercise.id}-${i}`}
              data={block}
              onChange={(updated) => {
                const newBlocks = [...blocks];
                newBlocks[i] = updated;
                setBlocks(newBlocks);
              }}
              onRemove={() => setBlocks(blocks.filter((_, idx) => idx !== i))}
            />
          ))}
        </div>
      )}

      {/* Add exercise */}
      <ExercisePicker
        exercises={exercises}
        selectedIds={blocks.map((b) => b.exercise.id)}
        onSelect={addExercise}
        onNewExercise={handleNewExercise}
      />

      {blocks.length > 0 && (
        <>
          <Separator />
          <div className="space-y-1.5">
            <Label htmlFor={`notes-${formId}`}>How did it go?</Label>
            <Textarea
              id={`notes-${formId}`}
              placeholder="Any PRs, how you felt, notes for next time..."
              value={sessionNotes}
              onChange={(e) => setSessionNotes(e.target.value)}
              className="resize-none"
              rows={3}
            />
          </div>
          <Separator />
          <div className="flex gap-3">
            <Button className="flex-1 gap-2" onClick={handleSave} disabled={saving}>
              <Save className="size-4" />
              {saving ? "Saving..." : "Save Workout"}
            </Button>
            {existingSession && (
              <Button
                variant="outline"
                size="icon"
                className="shrink-0 text-destructive hover:text-destructive"
                onClick={handleDelete}
                disabled={saving}
                type="button"
              >
                <Trash2 className="size-4" />
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
