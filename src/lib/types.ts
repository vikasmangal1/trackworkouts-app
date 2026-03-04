export type ExerciseCategory =
  | "chest"
  | "back"
  | "legs"
  | "shoulders"
  | "arms"
  | "core"
  | "cardio"
  | "full_body"
  | "yoga"
  | "swimming"
  | "sports"
  | "mobility";

export type Equipment =
  | "barbell"
  | "dumbbell"
  | "machine"
  | "bodyweight"
  | "cable"
  | "kettlebell"
  | "other";

export type UserGoal =
  | "general_fitness"
  | "muscle_gain"
  | "fat_loss"
  | "endurance"
  | "strength";

export type CoachQueryType =
  | "progressive_overload"
  | "rest_recommendation"
  | "nutrition_tips"
  | "general";

export interface ExerciseDTO {
  id: string;
  name: string;
  category: ExerciseCategory;
  equipment: Equipment;
  isCustom: boolean;
}

export interface WorkoutSetDTO {
  id: string;
  sessionId: string;
  exerciseId: string;
  exercise: ExerciseDTO;
  setNumber: number;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  notes: string | null;
  rpe: number | null;
}

export interface WorkoutSessionDTO {
  id: string;
  date: string;
  name: string | null;
  notes: string | null;
  sets: WorkoutSetDTO[];
}

export interface WorkoutSessionSummaryDTO {
  id: string;
  date: string;
  name: string | null;
  exerciseCount: number;
  totalSets: number;
}

export interface UserProfileDTO {
  id: string;
  name: string;
  age: number | null;
  weightKg: number | null;
  heightCm: number | null;
  goal: UserGoal;
}

export interface ProgressDataPoint {
  date: string;
  maxWeightKg: number;
  totalVolumeKg: number;
  totalReps: number;
}

export interface ProgressResponse {
  exercise: ExerciseDTO;
  dataPoints: ProgressDataPoint[];
}

export interface CoachRequest {
  queryType: CoachQueryType;
  exerciseId?: string;
  customQuestion?: string;
  /** Previous exchange — present when this is a follow-up question */
  priorExchange?: { question: string; answer: string };
}
