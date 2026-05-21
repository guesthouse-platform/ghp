export * from './property';

// Booking lifecycle states. Mirrors the BookingStatus enum in
// apps/server/prisma/schema.prisma. Once the Prisma client is generated,
// this should re-export `BookingStatus` from `@prisma/client` so there is
// a single source of truth across server and client.
export const BOOKING_STATUS = {
  PENDING_OWNER_APPROVAL: 'PENDING_OWNER_APPROVAL',
  CONFIRMED: 'CONFIRMED',
  DECLINED_PENDING_REFUND: 'DECLINED_PENDING_REFUND',
  REFUNDED: 'REFUNDED',
  COMPLETED: 'COMPLETED',
} as const;

export type BookingStatus = (typeof BOOKING_STATUS)[keyof typeof BOOKING_STATUS];
