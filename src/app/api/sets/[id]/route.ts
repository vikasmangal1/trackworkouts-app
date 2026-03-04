import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { reps, weightKg, durationSec, notes, rpe, setNumber } = body;

  const set = await prisma.workoutSet.update({
    where: { id },
    data: {
      ...(reps !== undefined && { reps: Number(reps) }),
      ...(weightKg !== undefined && { weightKg: Number(weightKg) }),
      ...(durationSec !== undefined && { durationSec: Number(durationSec) }),
      ...(notes !== undefined && { notes }),
      ...(rpe !== undefined && { rpe: Number(rpe) }),
      ...(setNumber !== undefined && { setNumber: Number(setNumber) }),
    },
    include: { exercise: true },
  });

  return NextResponse.json(set);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.workoutSet.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
