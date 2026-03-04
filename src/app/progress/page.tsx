"use client";

import { useState, useEffect, useCallback } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { format, parseISO } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Award } from "lucide-react";
import type { ExerciseDTO, ProgressResponse } from "@/lib/types";

const PERIOD_OPTIONS = [
  { value: "30", label: "Last 30 days" },
  { value: "90", label: "Last 90 days" },
  { value: "180", label: "Last 180 days" },
  { value: "365", label: "Last year" },
];

function formatDate(dateStr: string) {
  return format(parseISO(`${dateStr}T12:00:00`), "MMM d");
}

export default function ProgressPage() {
  const [exercises, setExercises] = useState<ExerciseDTO[]>([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string>("");
  const [days, setDays] = useState("90");
  const [progressData, setProgressData] = useState<ProgressResponse | null>(
    null
  );
  const [loadingExercises, setLoadingExercises] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(false);

  useEffect(() => {
    fetch("/api/exercises")
      .then((r) => r.json())
      .then((data: ExerciseDTO[]) => {
        setExercises(data);
        // Pre-select first exercise
        if (data.length > 0 && !selectedExerciseId) {
          setSelectedExerciseId(data[0].id);
        }
      })
      .finally(() => setLoadingExercises(false));
  }, []);

  const fetchProgress = useCallback(
    async (exerciseId: string, daysN: string) => {
      setLoadingProgress(true);
      setProgressData(null);
      try {
        const res = await fetch(
          `/api/progress?exerciseId=${exerciseId}&days=${daysN}`
        );
        if (res.ok) {
          const data = await res.json();
          setProgressData(data);
        }
      } finally {
        setLoadingProgress(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedExerciseId) {
      fetchProgress(selectedExerciseId, days);
    }
  }, [selectedExerciseId, days, fetchProgress]);

  const dataPoints = progressData?.dataPoints ?? [];

  // Personal records
  const maxWeight =
    dataPoints.length > 0
      ? dataPoints.reduce((max, d) =>
          d.maxWeightKg > max.maxWeightKg ? d : max
        )
      : null;
  const maxVolume =
    dataPoints.length > 0
      ? dataPoints.reduce((max, d) =>
          d.totalVolumeKg > max.totalVolumeKg ? d : max
        )
      : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Progress</h1>
        <p className="text-sm text-muted-foreground">
          Track your strength over time
        </p>
      </div>

      {/* Selectors */}
      <div className="mb-4 flex gap-3">
        <div className="flex-1">
          {loadingExercises ? (
            <Skeleton className="h-9 w-full" />
          ) : (
            <Select
              value={selectedExerciseId}
              onValueChange={setSelectedExerciseId}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Select exercise" />
              </SelectTrigger>
              <SelectContent>
                {exercises.map((ex) => (
                  <SelectItem key={ex.id} value={ex.id}>
                    {ex.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <Select value={days} onValueChange={setDays}>
          <SelectTrigger className="h-9 w-36 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((p) => (
              <SelectItem key={p.value} value={p.value}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {loadingProgress ? (
        <div className="space-y-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : dataPoints.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <TrendingUp className="size-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No data for this exercise in this period</p>
          <p className="text-xs mt-1">Log some workouts to see progress here</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Max Weight Chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Max Weight (kg)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart
                  data={dataPoints}
                  margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    tick={{ fontSize: 11 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    labelFormatter={(label) =>
                      format(
                        parseISO(`${label}T12:00:00`),
                        "EEE, MMM d, yyyy"
                      )
                    }
                    formatter={(value) => [`${value} kg`, "Max Weight"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="maxWeightKg"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Volume Chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Volume (kg)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart
                  data={dataPoints}
                  margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="date"
                    tickFormatter={formatDate}
                    tick={{ fontSize: 11 }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip
                    labelFormatter={(label) =>
                      format(
                        parseISO(`${label}T12:00:00`),
                        "EEE, MMM d, yyyy"
                      )
                    }
                    formatter={(value) => [`${value} kg`, "Volume"]}
                  />
                  <Line
                    type="monotone"
                    dataKey="totalVolumeKg"
                    stroke="oklch(0.6 0.18 145)"
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Personal Records */}
          {(maxWeight || maxVolume) && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Award className="size-4 text-yellow-500" />
                  Personal Records
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 text-sm">
                  {maxWeight && maxWeight.maxWeightKg > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Heaviest set
                      </span>
                      <span className="font-medium">
                        {maxWeight.maxWeightKg} kg{" "}
                        <span className="text-muted-foreground font-normal">
                          ({formatDate(maxWeight.date)})
                        </span>
                      </span>
                    </div>
                  )}
                  {maxVolume && maxVolume.totalVolumeKg > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">
                        Highest volume session
                      </span>
                      <span className="font-medium">
                        {maxVolume.totalVolumeKg.toLocaleString(undefined, {
                          maximumFractionDigits: 0,
                        })}{" "}
                        kg{" "}
                        <span className="text-muted-foreground font-normal">
                          ({formatDate(maxVolume.date)})
                        </span>
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">
                      Sessions tracked
                    </span>
                    <span className="font-medium">{dataPoints.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
