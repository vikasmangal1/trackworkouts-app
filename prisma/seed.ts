import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

const EXERCISES = [
  // Chest
  { name: "Bench Press", category: "chest", equipment: "barbell" },
  { name: "Incline Bench Press", category: "chest", equipment: "barbell" },
  { name: "Decline Bench Press", category: "chest", equipment: "barbell" },
  { name: "Dumbbell Bench Press", category: "chest", equipment: "dumbbell" },
  { name: "Dumbbell Flyes", category: "chest", equipment: "dumbbell" },
  { name: "Cable Crossover", category: "chest", equipment: "cable" },
  { name: "Push-Up", category: "chest", equipment: "bodyweight" },
  { name: "Chest Dip", category: "chest", equipment: "bodyweight" },
  // Back
  { name: "Deadlift", category: "back", equipment: "barbell" },
  { name: "Pull-Up", category: "back", equipment: "bodyweight" },
  { name: "Chin-Up", category: "back", equipment: "bodyweight" },
  { name: "Barbell Row", category: "back", equipment: "barbell" },
  { name: "Dumbbell Row", category: "back", equipment: "dumbbell" },
  { name: "Lat Pulldown", category: "back", equipment: "machine" },
  { name: "Seated Cable Row", category: "back", equipment: "cable" },
  { name: "T-Bar Row", category: "back", equipment: "barbell" },
  // Legs
  { name: "Squat", category: "legs", equipment: "barbell" },
  { name: "Front Squat", category: "legs", equipment: "barbell" },
  { name: "Romanian Deadlift", category: "legs", equipment: "barbell" },
  { name: "Leg Press", category: "legs", equipment: "machine" },
  { name: "Leg Curl", category: "legs", equipment: "machine" },
  { name: "Leg Extension", category: "legs", equipment: "machine" },
  { name: "Calf Raise", category: "legs", equipment: "machine" },
  { name: "Lunges", category: "legs", equipment: "dumbbell" },
  { name: "Bulgarian Split Squat", category: "legs", equipment: "dumbbell" },
  { name: "Hip Thrust", category: "legs", equipment: "barbell" },
  // Shoulders
  { name: "Overhead Press", category: "shoulders", equipment: "barbell" },
  { name: "Dumbbell Shoulder Press", category: "shoulders", equipment: "dumbbell" },
  { name: "Dumbbell Lateral Raise", category: "shoulders", equipment: "dumbbell" },
  { name: "Cable Lateral Raise", category: "shoulders", equipment: "cable" },
  { name: "Face Pull", category: "shoulders", equipment: "cable" },
  { name: "Rear Delt Fly", category: "shoulders", equipment: "dumbbell" },
  // Arms
  { name: "Barbell Curl", category: "arms", equipment: "barbell" },
  { name: "Dumbbell Curl", category: "arms", equipment: "dumbbell" },
  { name: "Hammer Curl", category: "arms", equipment: "dumbbell" },
  { name: "Preacher Curl", category: "arms", equipment: "barbell" },
  { name: "Cable Curl", category: "arms", equipment: "cable" },
  { name: "Tricep Pushdown", category: "arms", equipment: "cable" },
  { name: "Skull Crushers", category: "arms", equipment: "barbell" },
  { name: "Tricep Dip", category: "arms", equipment: "bodyweight" },
  { name: "Overhead Tricep Extension", category: "arms", equipment: "cable" },
  // Core
  { name: "Plank", category: "core", equipment: "bodyweight" },
  { name: "Crunch", category: "core", equipment: "bodyweight" },
  { name: "Cable Crunch", category: "core", equipment: "cable" },
  { name: "Hanging Leg Raise", category: "core", equipment: "bodyweight" },
  { name: "Ab Wheel Rollout", category: "core", equipment: "other" },
  { name: "Russian Twist", category: "core", equipment: "bodyweight" },
  // Cardio
  { name: "Treadmill Run", category: "cardio", equipment: "machine" },
  { name: "Stationary Bike", category: "cardio", equipment: "machine" },
  { name: "Rowing Machine", category: "cardio", equipment: "machine" },
  { name: "Jump Rope", category: "cardio", equipment: "other" },
  { name: "Stair Climber", category: "cardio", equipment: "machine" },
];

async function main() {
  console.log("Seeding exercises...");
  let created = 0;
  for (const exercise of EXERCISES) {
    await prisma.exercise.upsert({
      where: { name: exercise.name },
      update: {},
      create: { ...exercise, isCustom: false },
    });
    created++;
  }
  console.log(`Seeded ${created} exercises.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
