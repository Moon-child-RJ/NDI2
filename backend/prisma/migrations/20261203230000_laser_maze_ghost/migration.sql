-- Labyrinthe des Archives Oubliees : details du score et replay fantome
ALTER TABLE "MazeScore" ADD COLUMN "points" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "MazeScore" ADD COLUMN "timeLeft" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "MazeScore" ADD COLUMN "mode" VARCHAR(8) NOT NULL DEFAULT 'solo';
ALTER TABLE "MazeScore" ADD COLUMN "ghostPath" JSONB;
