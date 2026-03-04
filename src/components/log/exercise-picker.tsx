"use client";

import { useState, useCallback } from "react";
import { Check, ChevronsUpDown, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ExerciseDTO, ExerciseCategory, Equipment } from "@/lib/types";
import { toast } from "sonner";

const CATEGORIES: { value: ExerciseCategory; label: string }[] = [
  { value: "chest", label: "Chest" },
  { value: "back", label: "Back" },
  { value: "legs", label: "Legs" },
  { value: "shoulders", label: "Shoulders" },
  { value: "arms", label: "Arms" },
  { value: "core", label: "Core" },
  { value: "cardio", label: "Cardio" },
  { value: "full_body", label: "Full Body" },
];

const EQUIPMENT: { value: Equipment; label: string }[] = [
  { value: "barbell", label: "Barbell" },
  { value: "dumbbell", label: "Dumbbell" },
  { value: "machine", label: "Machine" },
  { value: "bodyweight", label: "Bodyweight" },
  { value: "cable", label: "Cable" },
  { value: "kettlebell", label: "Kettlebell" },
  { value: "other", label: "Other" },
];

interface ExercisePickerProps {
  exercises: ExerciseDTO[];
  selectedIds: string[];
  onSelect: (exercise: ExerciseDTO) => void;
  onNewExercise: (exercise: ExerciseDTO) => void;
}

export function ExercisePicker({
  exercises,
  selectedIds,
  onSelect,
  onNewExercise,
}: ExercisePickerProps) {
  const [open, setOpen] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState<ExerciseCategory>("chest");
  const [newEquipment, setNewEquipment] = useState<Equipment>("barbell");
  const [creating, setCreating] = useState(false);

  // Group exercises by category
  const grouped = exercises.reduce<Record<string, ExerciseDTO[]>>((acc, ex) => {
    const cat = ex.category;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ex);
    return acc;
  }, {});

  const handleCreate = useCallback(async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/exercises", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName.trim(),
          category: newCategory,
          equipment: newEquipment,
        }),
      });
      if (!res.ok) {
        const err = await res.json();
        toast.error(err.error ?? "Failed to create exercise");
        return;
      }
      const exercise: ExerciseDTO = await res.json();
      onNewExercise(exercise);
      setNewName("");
      setShowCreate(false);
      setOpen(false);
      toast.success(`${exercise.name} added`);
    } finally {
      setCreating(false);
    }
  }, [newName, newCategory, newEquipment, onNewExercise]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 w-full">
          <Plus className="size-4" />
          Add Exercise
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm p-0 gap-0">
        {showCreate ? (
          <>
            <DialogHeader className="px-4 pt-4 pb-2">
              <DialogTitle>New Exercise</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 px-4 pb-4">
              <div className="space-y-2">
                <Label htmlFor="ex-name">Name</Label>
                <Input
                  id="ex-name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Incline Dumbbell Press"
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={newCategory}
                  onValueChange={(v) => setNewCategory(v as ExerciseCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Equipment</Label>
                <Select
                  value={newEquipment}
                  onValueChange={(v) => setNewEquipment(v as Equipment)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EQUIPMENT.map((e) => (
                      <SelectItem key={e.value} value={e.value}>
                        {e.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowCreate(false)}
                >
                  Back
                </Button>
                <Button
                  className="flex-1"
                  onClick={handleCreate}
                  disabled={!newName.trim() || creating}
                >
                  Create
                </Button>
              </div>
            </div>
          </>
        ) : (
          <>
            <DialogHeader className="px-4 pt-4 pb-0">
              <DialogTitle>Add Exercise</DialogTitle>
            </DialogHeader>
            <Command>
              <CommandInput placeholder="Search exercises..." />
              <CommandList className="max-h-72">
                <CommandEmpty>
                  <div className="text-center py-2">
                    <p className="text-sm text-muted-foreground mb-2">
                      No exercises found
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCreate(true)}
                    >
                      <Plus className="size-3 mr-1" /> Create custom
                    </Button>
                  </div>
                </CommandEmpty>
                {Object.entries(grouped)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([category, exList]) => (
                    <CommandGroup
                      key={category}
                      heading={
                        category.charAt(0).toUpperCase() + category.slice(1)
                      }
                    >
                      {exList.map((ex) => (
                        <CommandItem
                          key={ex.id}
                          value={ex.name}
                          onSelect={() => {
                            onSelect(ex);
                            setOpen(false);
                          }}
                        >
                          <Check
                            className={`mr-2 size-4 ${
                              selectedIds.includes(ex.id)
                                ? "opacity-100"
                                : "opacity-0"
                            }`}
                          />
                          {ex.name}
                          <span className="ml-auto text-xs text-muted-foreground">
                            {ex.equipment}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ))}
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => setShowCreate(true)}>
                    <Plus className="mr-2 size-4" />
                    Create custom exercise
                  </CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
