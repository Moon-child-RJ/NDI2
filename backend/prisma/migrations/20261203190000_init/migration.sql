-- CreateTable
CREATE TABLE "Visitor" (
    "id" UUID NOT NULL,
    "username" VARCHAR(32) NOT NULL,
    "penguinConfig" JSONB NOT NULL,
    "unlockedDoors" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "visitedDoors" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "foundAnomalies" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "memoryScore" INTEGER NOT NULL DEFAULT 50,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Visitor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MazeScore" (
    "id" SERIAL NOT NULL,
    "username" VARCHAR(24) NOT NULL,
    "score" INTEGER NOT NULL,
    "timeSeconds" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MazeScore_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TelemetryLog" (
    "id" SERIAL NOT NULL,
    "sensorName" VARCHAR(32) NOT NULL,
    "stabilityValue" DOUBLE PRECISION NOT NULL,
    "memoryDensity" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "acousticLevel" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "anomalyDetected" BOOLEAN NOT NULL DEFAULT false,
    "visitorId" UUID,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TelemetryLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MazeScore_score_timeSeconds_idx" ON "MazeScore"("score" DESC, "timeSeconds");

-- CreateIndex
CREATE INDEX "TelemetryLog_recordedAt_idx" ON "TelemetryLog"("recordedAt");

