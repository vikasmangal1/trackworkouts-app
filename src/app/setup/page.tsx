"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dumbbell, Save } from "lucide-react";
import type { UserGoal } from "@/lib/types";

const GOALS: { value: UserGoal; label: string; description: string }[] = [
  {
    value: "general_fitness",
    label: "General Fitness",
    description: "Stay healthy and active",
  },
  {
    value: "muscle_gain",
    label: "Muscle Gain",
    description: "Build size and strength",
  },
  {
    value: "fat_loss",
    label: "Fat Loss",
    description: "Reduce body fat",
  },
  {
    value: "endurance",
    label: "Endurance",
    description: "Improve stamina",
  },
  {
    value: "strength",
    label: "Strength",
    description: "Maximize raw strength",
  },
];

export default function SetupPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [weightKg, setWeightKg] = useState("");
  const [heightCm, setHeightCm] = useState("");
  const [goal, setGoal] = useState<UserGoal>("general_fitness");

  // Load existing profile
  useEffect(() => {
    fetch("/api/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setName(data.name ?? "");
          setAge(data.age?.toString() ?? "");
          setWeightKg(data.weightKg?.toString() ?? "");
          setHeightCm(data.heightCm?.toString() ?? "");
          setGoal((data.goal as UserGoal) ?? "general_fitness");
        }
      });
  }, []);

  const handleSave = async () => {
    if (!name.trim()) {
      toast.error("Please enter your name");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          age: age ? Number(age) : null,
          weightKg: weightKg ? Number(weightKg) : null,
          heightCm: heightCm ? Number(heightCm) : null,
          goal,
        }),
      });
      if (res.ok) {
        toast.success("Profile saved!");
        router.push("/");
      } else {
        toast.error("Failed to save profile");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-foreground">
          <Dumbbell className="size-5 text-background" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Your Profile</h1>
          <p className="text-sm text-muted-foreground">
            Helps the AI give better advice
          </p>
        </div>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground font-medium uppercase tracking-wide">
              Basic Info
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="age">Age</Label>
                <Input
                  id="age"
                  type="number"
                  inputMode="numeric"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="years"
                  min="10"
                  max="100"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="weight">Weight</Label>
                <div className="relative">
                  <Input
                    id="weight"
                    type="number"
                    inputMode="decimal"
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    placeholder="75"
                    className="pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    kg
                  </span>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="height">Height</Label>
                <div className="relative">
                  <Input
                    id="height"
                    type="number"
                    inputMode="decimal"
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    placeholder="175"
                    className="pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    cm
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm text-muted-foreground font-medium uppercase tracking-wide">
              Training Goal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 gap-2">
              {GOALS.map((g) => (
                <button
                  key={g.value}
                  type="button"
                  onClick={() => setGoal(g.value)}
                  className={`flex items-center justify-between rounded-lg border px-4 py-3 text-left transition-colors ${
                    goal === g.value
                      ? "border-foreground bg-foreground text-background"
                      : "border-border hover:bg-muted/50"
                  }`}
                >
                  <span className="font-medium text-sm">{g.label}</span>
                  <span
                    className={`text-xs ${
                      goal === g.value
                        ? "text-background/70"
                        : "text-muted-foreground"
                    }`}
                  >
                    {g.description}
                  </span>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        <Button
          className="w-full gap-2"
          size="lg"
          onClick={handleSave}
          disabled={saving}
        >
          <Save className="size-4" />
          {saving ? "Saving..." : "Save Profile"}
        </Button>
      </div>
    </div>
  );
}
