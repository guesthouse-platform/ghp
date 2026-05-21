import { z } from 'zod';

export const PROPERTY_TYPES = ['GUEST_HOUSE', 'HOTEL', 'FURNISHED_APARTMENT'] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];

export const createPropertyInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(80),
  pricePerNightXaf: z.number().int().positive(),
  propertyType: z.enum(PROPERTY_TYPES),
  description: z.string().trim().min(1).max(2000),
  ownerId: z.string().uuid(),
});

export type CreatePropertyInput = z.infer<typeof createPropertyInputSchema>;

export type Property = CreatePropertyInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};
