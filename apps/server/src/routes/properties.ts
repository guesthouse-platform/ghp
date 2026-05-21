import { Router, type Request, type Response } from 'express';
import { createPropertyInputSchema, type Property } from 'shared-types';
import { prisma } from '../prisma';

const router = Router();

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

  const body: Property = {
    ...parsed.data,
    id: created.id,
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };

  return res.status(201).json(body);
});

export default router;
