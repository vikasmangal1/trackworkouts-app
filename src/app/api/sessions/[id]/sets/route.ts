import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const sets = await prisma.workoutSet.findMany({
    where: { sessionId: id },
    include: { exercise: true },
    orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
  });
  return NextResponse.json(sets);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: sessionId } = await params;
  const body = await request.json();
  const { exerciseId, setNumber, reps, weightKg, durationSec, notes, rpe } =
    body;

  if (!exerciseId || setNumber === undefined) {
    return NextResponse.json(
      { error: "exerciseId and setNumber are required" },
      { status: 400 }
    );
  }

  const set = await prisma.workoutSet.create({
    data: {
      sessionId,
      exerciseId,
      setNumber: Number(setNumber),
      reps: reps !== undefined ? Number(reps) : null,
      weightKg: weightKg !== undefined ? Number(weightKg) : null,
      durationSec: durationSec !== undefined ? Number(durationSec) : null,
      notes: notes ?? null,
      rpe: rpe !== undefined ? Number(rpe) : null,
    },
    include: { exercise: true },
  });

  return NextResponse.json(set, { status: 201 });
}
