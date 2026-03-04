"use client";

import { useState, useEffect, useCallback } from "react";
import { format, parseISO } from "date-fns";
import Link from "next/link";
import { DayPicker } from "react-day-picker";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Dumbbell, Edit } from "lucide-react";
import type { WorkoutSessionSummaryDTO, WorkoutSessionDTO } from "@/lib/types";

export default function HistoryPage() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthlySessions, setMonthlySessions] = useState<WorkoutSessionSummaryDTO[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSessions, setSelectedSessions] = useState<WorkoutSessionDTO[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);

  const monthKey = format(currentMonth, "yyyy-MM");

  const fetchMonth = useCallback(async (month: string) => {
    setLoadingMonth(true);
    try {
      const res = await fetch(`/api/sessions?month=${month}`);
      if (res.ok) setMonthlySessions(await res.json());
    } finally {
      setLoadingMonth(false);
    }
  }, []);

  useEffect(() => {
    fetchMonth(monthKey);
  }, [monthKey, fetchMonth]);

  const fetchSessions = useCallback(async (date: string) => {
    setLoadingSession(true);
    setSelectedSessions([]);
    try {
      const res = await fetch(`/api/sessions?date=${date}`);
      if (res.ok) setSelectedSessions(await res.json());
    } finally {
      setLoadingSession(false);
    }
  }, []);

  const handleDayClick = (date: Date | undefined) => {
    if (!date) return;
    const dateStr = format(date, "yyyy-MM-dd");
    const hasSession = monthlySessions.some((s) => s.date === dateStr);
    if (!hasSession) {
      setSelectedDate(null);
      setSelectedSessions([]);
      return;
    }
    setSelectedDate(dateStr);
    fetchSessions(dateStr);
  };

  const workoutDates = [...new Set(monthlySessions.map((s) => s.date))].map((d) =>
    parseISO(`${d}T12:00:00`)
  );
  const uniqueWorkoutDays = new Set(monthlySessions.map((s) => s.date)).size;

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">History</h1>
        <p className="text-sm text-muted-foreground">Your workout calendar</p>
      </div>

      <Card className="mb-4">
        <CardContent className="pt-4 pb-2 px-2">
          <DayPicker
            mode="single"
            selected={selectedDate ? parseISO(`${selectedDate}T12:00:00`) : undefined}
            onSelect={handleDayClick}
            month={currentMonth}
            onMonthChange={setCurrentMonth}
            modifiers={{ hasWorkout: workoutDates }}
            modifiersClassNames={{ hasWorkout: "rdp-day--has-workout" }}
            classNames={{ root: "w-full", month_grid: "w-full" }}
            footer={
              loadingMonth ? (
                <p className="text-xs text-muted-foreground text-center py-2">Loading...</p>
              ) : (
                <p className="text-xs text-muted-foreground text-center py-2">
                  {uniqueWorkoutDays} workout day{uniqueWorkoutDays !== 1 ? "s" : ""} this month
                </p>
              )
            }
          />
        </CardContent>
      </Card>

      {selectedDate && (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">
                {format(parseISO(`${selectedDate}T12:00:00`), "EEEE, MMMM d")}
              </CardTitle>
              <Link href={`/log/${selectedDate}`}>
                <Button variant="outline" size="sm" className="gap-1.5 h-8">
                  <Edit className="size-3.5" />
                  Edit
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {loadingSession ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            ) : (
              <div className="space-y-6">
                {selectedSessions.map((session, idx) => (
                  <SessionDetail
                    key={session.id}
                    session={session}
                    showDivider={idx < selectedSessions.length - 1}
                  />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {!selectedDate && monthlySessions.length === 0 && !loadingMonth && (
        <div className="text-center py-8 text-muted-foreground">
          <Dumbbell className="size-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No workouts this month</p>
          <Link href="/log" className="mt-3 inline-block">
            <Button variant="outline" size="sm">Log a workout</Button>
          </Link>
        </div>
      )}

      {!selectedDate && monthlySessions.length > 0 && (
        <p className="text-center text-sm text-muted-foreground py-4">
          Tap a highlighted date to view details
        </p>
      )}
    </div>
  );
}

function SessionDetail({
  session,
  showDivider,
}: {
  session: WorkoutSessionDTO;
  showDivider: boolean;
}) {
  const exerciseGroups = Object.entries(
    session.sets.reduce<Record<string, typeof session.sets>>((acc, s) => {
      if (!acc[s.exerciseId]) acc[s.exerciseId] = [];
      acc[s.exerciseId].push(s);
      return acc;
    }, {})
  ).map(([, sets]) => ({ exercise: sets[0].exercise, sets }));

  return (
    <div>
      {session.name && (
        <p className="text-sm font-semibold mb-3">{session.name}</p>
      )}

      <div className="flex gap-4 text-sm mb-3">
        <div>
          <p className="font-semibold">{exerciseGroups.length}</p>
          <p className="text-muted-foreground">exercises</p>
        </div>
        <div>
          <p className="font-semibold">{session.sets.length}</p>
          <p className="text-muted-foreground">sets</p>
        </div>
      </div>

      <div className="space-y-3">
        {exerciseGroups.map(({ exercise, sets }) => (
          <div key={exercise.id}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium">{exercise.name}</span>
              <Badge variant="secondary" className="text-xs">{sets.length} sets</Badge>
            </div>
            <div className="space-y-0.5">
              {sets.map((s) => (
                <div key={s.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="w-4 text-center">{s.setNumber}</span>
                  {s.weightKg !== null && <span>{s.weightKg} kg</span>}
                  {s.reps !== null && <span>× {s.reps} reps</span>}
                  {s.durationSec !== null && (
                    <span>
                      {s.durationSec >= 60
                        ? `${Math.floor(s.durationSec / 60)}m${s.durationSec % 60 > 0 ? ` ${s.durationSec % 60}s` : ""}`
                        : `${s.durationSec}s`}
                    </span>
                  )}
                  {s.rpe !== null && <span className="text-muted-foreground/60">RPE {s.rpe}</span>}
                  {s.notes && <span className="italic">&ldquo;{s.notes}&rdquo;</span>}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {session.notes && (
        <p className="text-sm text-muted-foreground italic border-l-2 pl-3 mt-3">
          {session.notes}
        </p>
      )}

      {showDivider && <div className="mt-4 border-t" />}
    </div>
  );
}
