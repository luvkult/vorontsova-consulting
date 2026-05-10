-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('AVAILABLE', 'BOOKED', 'COMPLETED', 'CANCELED');

-- CreateTable
CREATE TABLE "BookingSlot" (
    "id" TEXT NOT NULL,
    "hostId" TEXT NOT NULL,
    "attendeeId" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "durationMin" INTEGER NOT NULL DEFAULT 30,
    "status" "BookingStatus" NOT NULL DEFAULT 'AVAILABLE',
    "topic" TEXT,
    "attendeeNote" TEXT,
    "hostNote" TEXT,
    "wherebyMeetingId" TEXT,
    "wherebyRoomUrl" TEXT,
    "reminded24h" BOOLEAN NOT NULL DEFAULT false,
    "reminded1h" BOOLEAN NOT NULL DEFAULT false,
    "bookedAt" TIMESTAMP(3),
    "canceledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BookingSlot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BookingSlot_hostId_startAt_idx" ON "BookingSlot"("hostId", "startAt");

-- CreateIndex
CREATE INDEX "BookingSlot_attendeeId_startAt_idx" ON "BookingSlot"("attendeeId", "startAt");

-- CreateIndex
CREATE INDEX "BookingSlot_status_startAt_idx" ON "BookingSlot"("status", "startAt");

-- AddForeignKey
ALTER TABLE "BookingSlot" ADD CONSTRAINT "BookingSlot_hostId_fkey" FOREIGN KEY ("hostId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BookingSlot" ADD CONSTRAINT "BookingSlot_attendeeId_fkey" FOREIGN KEY ("attendeeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
