"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import type { ExerciseDTO } from "@/lib/types";

export interface ExerciseBlockData {
  exercise: ExerciseDTO;
  text: string;
}

interface ExerciseBlockProps {
  data: ExerciseBlockData;
  onChange: (updated: ExerciseBlockData) => void;
  onRemove: () => void;
}

const CATEGORY_COLORS: Record<string, string> = {
  chest: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
  back: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
  legs: "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
  shoulders: "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300",
  arms: "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
  core: "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
  cardio: "bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300",
  full_body: "bg-pink-100 text-pink-700 dark:bg-pink-950 dark:text-pink-300",
};

function formatText(raw: string): string {
  let s = raw.trim();
  if (!s) return s;
  s = s.replace(/(\d)\s*x\s*(\d)/gi, "$1 × $2");
  s = s.replace(/(\d+(?:\.\d+)?)\s*kg/gi, "$1kg");
  s = s.replace(/(\d+(?:\.\d+)?)\s*min(?:ute)?s?\b/gi, "$1 min");
  s = s.replace(/(\d+)\s*sec(?:ond)?s?\b/gi, "$1s");
  return s;
}

export function ExerciseBlock({ data, onChange, onRemove }: ExerciseBlockProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 space-y-1.5 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-medium truncate">{data.exercise.name}</span>
          <Badge
            className={`text-[10px] shrink-0 ${CATEGORY_COLORS[data.exercise.category] ?? "bg-muted text-muted-foreground"}`}
            variant="outline"
          >
            {data.exercise.category}
          </Badge>
        </div>
        <Input
          value={data.text}
          onChange={(e) => onChange({ ...data, text: e.target.value })}
          onBlur={(e) => {
            const formatted = formatText(e.target.value);
            if (formatted !== data.text) onChange({ ...data, text: formatted });
          }}
          placeholder="e.g. 80kg × 8, 30 min, 3 laps..."
          className="h-9 text-sm"
        />
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
        onClick={onRemove}
        type="button"
      >
        <X className="size-4" />
      </Button>
    </div>
  );
}
