import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fromUtcDate } from "@/lib/workout-utils";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await prisma.workoutSession.findUnique({
    where: { id },
    include: {
      sets: {
        include: { exercise: true },
        orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
      },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  return NextResponse.json({
    ...session,
    date: fromUtcDate(session.date),
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const { name, notes } = body;

  const session = await prisma.workoutSession.update({
    where: { id },
    data: {
      name: name !== undefined ? (name || null) : undefined,
      notes: notes !== undefined ? (notes || null) : undefined,
    },
    include: {
      sets: {
        include: { exercise: true },
        orderBy: [{ exerciseId: "asc" }, { setNumber: "asc" }],
      },
    },
  });

  return NextResponse.json({
    ...session,
    date: fromUtcDate(session.date),
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.workoutSession.delete({ where: { id } });
  return new NextResponse(null, { status: 204 });
}
