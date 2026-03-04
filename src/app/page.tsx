import Link from "next/link";
import { format } from "date-fns";
import { prisma } from "@/lib/prisma";
import { fromUtcDate, todayISO } from "@/lib/workout-utils";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dumbbell, TrendingUp, Bot, Plus, ChevronRight } from "lucide-react";

export const revalidate = 0;

async function getDashboardData() {
  const today = todayISO();

  const [todaySessions, lastSessions] = await Promise.all([
    prisma.workoutSession.findMany({
      where: { date: new Date(`${today}T00:00:00.000Z`) },
      include: {
        sets: {
          include: { exercise: true },
          orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
        },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.workoutSession.findMany({
      orderBy: { date: "desc" },
      take: 6,
      select: { id: true, date: true, name: true, sets: { select: { exerciseId: true } } },
    }),
  ]);

  const allTodaySets = todaySessions.flatMap((s) => s.sets);
  const todayData =
    todaySessions.length > 0
      ? {
          date: fromUtcDate(todaySessions[0].date),
          sessionCount: todaySessions.length,
          exerciseCount: new Set(allTodaySets.map((s) => s.exerciseId)).size,
          exercises: Object.entries(
            allTodaySets.reduce<Record<string, string>>((acc, s) => {
              acc[s.exerciseId] = s.exercise.name;
              return acc;
            }, {})
          ).map(([, name]) => name),
          totalSets: allTodaySets.length,
        }
      : null;

  // Group by date to show one row per day in recent activity
  const byDate = new Map<string, { date: string; exerciseIds: Set<string>; totalSets: number }>();
  for (const s of lastSessions) {
    const d = fromUtcDate(s.date);
    if (!byDate.has(d)) byDate.set(d, { date: d, exerciseIds: new Set(), totalSets: 0 });
    const entry = byDate.get(d)!;
    s.sets.forEach((set) => entry.exerciseIds.add(set.exerciseId));
    entry.totalSets += s.sets.length;
  }
  const recentActivity = [...byDate.values()].slice(0, 3).map((e) => ({
    date: e.date,
    exerciseCount: e.exerciseIds.size,
    totalSets: e.totalSets,
  }));

  return { todayData, recentActivity };
}

export default async function DashboardPage() {
  const { todayData, recentActivity } = await getDashboardData();
  const today = new Date();
  const todayFormatted = format(today, "EEEE, MMMM d");

  return (
    <div className="mx-auto max-w-lg px-4 py-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Track Workouts</h1>
          <p className="text-sm text-muted-foreground">{todayFormatted}</p>
        </div>
        <ThemeToggle />
      </div>

      {/* Today's Workout */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Today</CardTitle>
            <Link href={`/log/${todayData?.date ?? todayISO()}`}>
              <Button variant="ghost" size="sm" className="h-8 gap-1">
                {todayData ? "Edit" : "Log"} <ChevronRight className="size-3" />
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {todayData ? (
            <div className="space-y-3">
              <div className="flex gap-4 text-sm">
                {todayData.sessionCount > 1 && (
                  <div>
                    <p className="font-semibold">{todayData.sessionCount}</p>
                    <p className="text-muted-foreground">sessions</p>
                  </div>
                )}
                <div>
                  <p className="font-semibold">{todayData.exerciseCount}</p>
                  <p className="text-muted-foreground">exercises</p>
                </div>
                <div>
                  <p className="font-semibold">{todayData.totalSets}</p>
                  <p className="text-muted-foreground">sets</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {todayData.exercises.map((ex) => (
                  <Badge key={ex} variant="secondary" className="text-xs">
                    {ex}
                  </Badge>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3 text-center py-2">
              <div className="flex justify-center">
                <Dumbbell className="size-10 text-muted-foreground/40" />
              </div>
              <p className="text-sm text-muted-foreground">
                No workout logged yet today
              </p>
              <Link href="/log">
                <Button className="gap-2">
                  <Plus className="size-4" />
                  Log Today&apos;s Workout
                </Button>
              </Link>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <Card className="mb-4">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recent Activity</CardTitle>
              <Link href="/history">
                <Button variant="ghost" size="sm" className="h-8 gap-1">
                  All <ChevronRight className="size-3" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {recentActivity.map((session) => (
                <Link key={session.date} href={`/log/${session.date}`}>
                  <div className="flex items-center justify-between rounded-lg p-2 hover:bg-muted/50 transition-colors">
                    <p className="text-sm font-medium">
                      {format(
                        new Date(`${session.date}T12:00:00`),
                        "EEE, MMM d"
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {session.exerciseCount} exercises · {session.totalSets} sets
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* AI Coach CTA */}
      <Card className="border-dashed">
        <CardContent className="flex items-center gap-4 pt-4 pb-4">
          <div className="flex size-12 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-950">
            <Bot className="size-6 text-blue-500" />
          </div>
          <div className="flex-1">
            <p className="font-medium">AI Coach</p>
            <p className="text-sm text-muted-foreground">
              Get insights on overload, rest & nutrition
            </p>
          </div>
          <Link href="/coach">
            <Button variant="outline" size="sm" className="gap-1">
              Ask <TrendingUp className="size-3" />
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
