import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");
  const category = searchParams.get("category");

  const exercises = await prisma.exercise.findMany({
    where: {
      ...(search && {
        name: { contains: search },
      }),
      ...(category && { category }),
    },
    orderBy: [{ isCustom: "asc" }, { category: "asc" }, { name: "asc" }],
  });

  return NextResponse.json(exercises);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, category, equipment } = body;

  if (!name || !category) {
    return NextResponse.json(
      { error: "name and category are required" },
      { status: 400 }
    );
  }

  const existing = await prisma.exercise.findUnique({ where: { name } });
  if (existing) {
    return NextResponse.json(
      { error: "Exercise with this name already exists" },
      { status: 409 }
    );
  }

  const exercise = await prisma.exercise.create({
    data: {
      name,
      category,
      equipment: equipment ?? "other",
      isCustom: true,
    },
  });

  return NextResponse.json(exercise, { status: 201 });
}
