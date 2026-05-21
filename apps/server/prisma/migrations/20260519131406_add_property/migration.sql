-- CreateEnum
CREATE TYPE "BookingStatus" AS ENUM ('PENDING_OWNER_APPROVAL', 'CONFIRMED', 'DECLINED_PENDING_REFUND', 'REFUNDED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "PropertyType" AS ENUM ('GUEST_HOUSE', 'HOTEL', 'FURNISHED_APARTMENT');

-- CreateTable
CREATE TABLE "Property" (
    "id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "city" VARCHAR(80) NOT NULL,
    "pricePerNightXaf" INTEGER NOT NULL,
    "propertyType" "PropertyType" NOT NULL,
    "description" VARCHAR(2000) NOT NULL,
    "ownerId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Property_pkey" PRIMARY KEY ("id")
);
