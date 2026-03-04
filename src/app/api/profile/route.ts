import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const profile = await prisma.userProfile.findFirst();
  if (!profile) {
    return NextResponse.json(null, { status: 404 });
  }
  return NextResponse.json(profile);
}

export async function PUT(request: NextRequest) {
  const body = await request.json();
  const { name, age, weightKg, heightCm, goal } = body;

  const existing = await prisma.userProfile.findFirst();

  const data = {
    name: name ?? "Athlete",
    age: age ? Number(age) : null,
    weightKg: weightKg ? Number(weightKg) : null,
    heightCm: heightCm ? Number(heightCm) : null,
    goal: goal ?? "general_fitness",
  };

  if (existing) {
    const updated = await prisma.userProfile.update({
      where: { id: existing.id },
      data,
    });
    return NextResponse.json(updated);
  } else {
    const created = await prisma.userProfile.create({ data });
    return NextResponse.json(created, { status: 201 });
  }
}
