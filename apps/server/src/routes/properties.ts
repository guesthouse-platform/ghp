import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  createPropertyInputSchema,
  type Property,
  type PropertyType,
} from 'shared-types';
import { prisma } from '../prisma';

type PropertyRow = {
  id: string;
  name: string;
  city: string;
  pricePerNightXaf: number;
  propertyType: PropertyType;
  description: string;
  ownerId: string;
  createdAt: Date;
  updatedAt: Date;
};

function toPropertyDto(row: PropertyRow): Property {
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    pricePerNightXaf: row.pricePerNightXaf,
    propertyType: row.propertyType,
    description: row.description,
    ownerId: row.ownerId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const idParamSchema = z.string().uuid();

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const rows = await prisma.property.findMany({
    orderBy: { createdAt: 'desc' },
  });
  return res.status(200).json(rows.map(toPropertyDto));
});

router.get('/:id', async (req: Request, res: Response) => {
  const parsed = idParamSchema.safeParse(req.params.id);
  if (!parsed.success) {
    return res.status(400).json({
      error: { code: 'VALIDATION_ERROR', message: 'Invalid property id' },
    });
  }

  const row = await prisma.property.findUnique({ where: { id: parsed.data } });
  if (!row) {
    return res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Property not found' },
    });
  }

  return res.status(200).json(toPropertyDto(row));
});

router.post('/', async (req: Request, res: Response) => {
  const parsed = createPropertyInputSchema.safeParse(req.body);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path.join('.') || '_';
      if (!(key in fields)) fields[key] = issue.message;
    }
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        fields,
      },
    });
  }

  const created = await prisma.property.create({ data: parsed.data });
  return res.status(201).json(toPropertyDto(created));
});

export default router;
