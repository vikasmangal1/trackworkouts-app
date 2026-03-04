"use client";

import { Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface SetRowValue {
  id?: string;
  setNumber: number;
  text: string;
  isNew?: boolean;
}

interface SetRowProps {
  value: SetRowValue;
  onChange: (updated: SetRowValue) => void;
  onDelete: () => void;
  onBlur?: () => void;
}

function formatSetText(raw: string): string {
  let s = raw.trim();
  if (!s) return s;
  // Normalize × symbol (standalone "x")
  s = s.replace(/(\d)\s*x\s*(\d)/gi, "$1 × $2");
  // Normalize weight: "80 kg" → "80kg"
  s = s.replace(/(\d+(?:\.\d+)?)\s*kg/gi, "$1kg");
  // Normalize minutes: "30minutes", "30minute", "30mins" → "30 min"
  s = s.replace(/(\d+(?:\.\d+)?)\s*min(?:utes?|s)?\b/gi, "$1 min");
  // Normalize seconds: "30seconds", "30secs" → "30s"
  s = s.replace(/(\d+)\s*sec(?:onds?)?\b/gi, "$1s");
  return s;
}

export function SetRow({ value, onChange, onDelete, onBlur }: SetRowProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-5 text-center text-xs font-semibold text-muted-foreground">
        {value.setNumber}
      </span>
      <Input
        value={value.text}
        onChange={(e) => onChange({ ...value, text: e.target.value })}
        onBlur={(e) => {
          const formatted = formatSetText(e.target.value);
          if (formatted !== value.text) onChange({ ...value, text: formatted });
          onBlur?.();
        }}
        placeholder="e.g. 80kg × 8, 30 min, 10 laps..."
        className="h-9 min-w-0 flex-1 text-sm"
      />
      <Button
        variant="ghost"
        size="icon"
        className="size-9 shrink-0 text-muted-foreground hover:text-destructive"
        onClick={onDelete}
        type="button"
        aria-label="Delete set"
      >
        <Trash2 className="size-3.5" />
      </Button>
    </div>
  );
}
