-- Store snapshots: deleting a reusable template must not erase a planned exercise.
ALTER TABLE "TrainingStage" ADD COLUMN "exercises" JSONB;
