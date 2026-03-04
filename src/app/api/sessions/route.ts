import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toUtcDate, fromUtcDate } from "@/lib/workout-utils";
import { format, startOfMonth, endOfMonth } from "date-fns";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month"); // "2026-03"
  const date = searchParams.get("date"); // "2026-03-02"
  const limit = searchParams.get("limit"); // "10"

  if (date) {
    const sessions = await prisma.workoutSession.findMany({
      where: { date: toUtcDate(date) },
      include: {
        sets: {
          include: { exercise: true },
          orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(
      sessions.map((s) => ({
        ...s,
        date: fromUtcDate(s.date),
      }))
    );
  }

  if (month) {
    const [year, mon] = month.split("-").map(Number);
    const start = startOfMonth(new Date(year, mon - 1));
    const end = endOfMonth(new Date(year, mon - 1));

    const sessions = await prisma.workoutSession.findMany({
      where: {
        date: {
          gte: new Date(`${format(start, "yyyy-MM-dd")}T00:00:00.000Z`),
          lte: new Date(`${format(end, "yyyy-MM-dd")}T00:00:00.000Z`),
        },
      },
      include: {
        sets: { select: { exerciseId: true } },
      },
      orderBy: { date: "asc" },
    });

    return NextResponse.json(
      sessions.map((s) => ({
        id: s.id,
        date: fromUtcDate(s.date),
        name: s.name,
        exerciseCount: new Set(s.sets.map((set) => set.exerciseId)).size,
        totalSets: s.sets.length,
      }))
    );
  }

  // Default: return recent sessions as summaries
  const n = limit ? Number(limit) : 10;
  const sessions = await prisma.workoutSession.findMany({
    include: { sets: { select: { exerciseId: true } } },
    orderBy: { date: "desc" },
    take: n,
  });

  return NextResponse.json(
    sessions.map((s) => ({
      id: s.id,
      date: fromUtcDate(s.date),
      name: s.name,
      exerciseCount: new Set(s.sets.map((set) => set.exerciseId)).size,
      totalSets: s.sets.length,
    }))
  );
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { date, name, notes } = body;

  if (!date) {
    return NextResponse.json({ error: "date is required" }, { status: 400 });
  }

  const session = await prisma.workoutSession.create({
    data: {
      date: toUtcDate(date),
      name: name ?? null,
      notes: notes ?? null,
    },
  });

  return NextResponse.json(
    { id: session.id, date: fromUtcDate(session.date) },
    { status: 201 }
  );
}
