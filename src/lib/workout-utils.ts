import { differenceInCalendarDays, parseISO, format, subDays } from "date-fns";

export function calculateStreak(sessionDates: string[]): number {
  if (sessionDates.length === 0) return 0;

  const sorted = [...sessionDates].sort().reverse();
  const today = format(new Date(), "yyyy-MM-dd");
  const yesterday = format(subDays(new Date(), 1), "yyyy-MM-dd");

  if (sorted[0] !== today && sorted[0] !== yesterday) return 0;

  let streak = 1;
  for (let i = 1; i < sorted.length; i++) {
    const diff = differenceInCalendarDays(
      parseISO(sorted[i - 1]),
      parseISO(sorted[i])
    );
    if (diff === 1) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function calculateVolume(
  sets: Array<{ reps: number | null; weightKg: number | null }>
): number {
  return sets.reduce((sum, set) => {
    if (set.reps && set.weightKg) {
      return sum + set.reps * set.weightKg;
    }
    return sum;
  }, 0);
}

export function toUtcDate(dateStr: string): Date {
  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function fromUtcDate(date: Date): string {
  return format(new Date(date.getTime() + date.getTimezoneOffset() * 60000), "yyyy-MM-dd");
}

export function todayISO(): string {
  return format(new Date(), "yyyy-MM-dd");
}
