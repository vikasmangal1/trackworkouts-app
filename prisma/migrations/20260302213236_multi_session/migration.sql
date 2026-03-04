/*
  Warnings:

  - You are about to drop the column `durationMin` on the `WorkoutSession` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_WorkoutSession" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "date" DATETIME NOT NULL,
    "name" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_WorkoutSession" ("createdAt", "date", "id", "notes", "updatedAt") SELECT "createdAt", "date", "id", "notes", "updatedAt" FROM "WorkoutSession";
DROP TABLE "WorkoutSession";
ALTER TABLE "new_WorkoutSession" RENAME TO "WorkoutSession";
CREATE INDEX "WorkoutSession_date_idx" ON "WorkoutSession"("date");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
