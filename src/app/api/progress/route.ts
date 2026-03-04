import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fromUtcDate } from "@/lib/workout-utils";
import { subDays, format } from "date-fns";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const exerciseId = searchParams.get("exerciseId");
  const days = Number(searchParams.get("days") ?? "90");

  if (!exerciseId) {
    return NextResponse.json(
      { error: "exerciseId is required" },
      { status: 400 }
    );
  }

  const exercise = await prisma.exercise.findUnique({
    where: { id: exerciseId },
  });

  if (!exercise) {
    return NextResponse.json({ error: "Exercise not found" }, { status: 404 });
  }

  const since = subDays(new Date(), days);
  const sinceStr = format(since, "yyyy-MM-dd");

  const sets = await prisma.workoutSet.findMany({
    where: {
      exerciseId,
      session: {
        date: { gte: new Date(`${sinceStr}T00:00:00.000Z`) },
      },
    },
    include: {
      session: { select: { date: true } },
    },
    orderBy: { session: { date: "asc" } },
  });

  // Group by date
  const byDate = sets.reduce<
    Record<
      string,
      { weights: number[]; reps: number[]; volumes: number[] }
    >
  >((acc, set) => {
    const dateStr = fromUtcDate(set.session.date);
    if (!acc[dateStr]) acc[dateStr] = { weights: [], reps: [], volumes: [] };
    if (set.weightKg !== null) acc[dateStr].weights.push(set.weightKg);
    if (set.reps !== null) acc[dateStr].reps.push(set.reps);
    if (set.weightKg !== null && set.reps !== null) {
      acc[dateStr].volumes.push(set.weightKg * set.reps);
    }
    return acc;
  }, {});

  const dataPoints = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, data]) => ({
      date,
      maxWeightKg: data.weights.length > 0 ? Math.max(...data.weights) : 0,
      totalVolumeKg: data.volumes.reduce((sum, v) => sum + v, 0),
      totalReps: data.reps.reduce((sum, r) => sum + r, 0),
    }));

  return NextResponse.json({
    exercise: {
      id: exercise.id,
      name: exercise.name,
      category: exercise.category,
      equipment: exercise.equipment,
      isCustom: exercise.isCustom,
    },
    dataPoints,
  });
}
