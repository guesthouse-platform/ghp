import { describe, it, expect } from 'vitest';
import {
  PROPERTY_TYPES,
  createPropertyInputSchema,
  type CreatePropertyInput,
} from '../src';

const validInput: CreatePropertyInput = {
  name: 'Sunrise Guest House',
  city: 'Douala',
  pricePerNightXaf: 25000,
  propertyType: 'GUEST_HOUSE',
  description: 'Quiet 6-room villa near Bonanjo.',
  ownerId: '11111111-1111-4111-8111-111111111111',
};

describe('createPropertyInputSchema', () => {
  it('accepts a well-formed input', () => {
    const result = createPropertyInputSchema.safeParse(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(validInput);
    }
  });

  it('trims whitespace on string fields', () => {
    const result = createPropertyInputSchema.safeParse({
      ...validInput,
      name: '  Sunrise Guest House  ',
      city: '  Douala  ',
      description: '  Quiet villa.  ',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe('Sunrise Guest House');
      expect(result.data.city).toBe('Douala');
      expect(result.data.description).toBe('Quiet villa.');
    }
  });

  describe('missing required fields', () => {
    const requiredFields: Array<keyof CreatePropertyInput> = [
      'name',
      'city',
      'pricePerNightXaf',
      'propertyType',
      'description',
      'ownerId',
    ];

    for (const field of requiredFields) {
      it(`rejects when ${field} is missing`, () => {
        const { [field]: _omitted, ...rest } = validInput;
        const result = createPropertyInputSchema.safeParse(rest);
        expect(result.success).toBe(false);
        if (!result.success) {
          const paths = result.error.issues.map((i) => i.path.join('.'));
          expect(paths).toContain(field);
        }
      });
    }
  });

  describe('pricePerNightXaf', () => {
    it('rejects zero', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        pricePerNightXaf: 0,
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join('.'));
        expect(paths).toContain('pricePerNightXaf');
      }
    });

    it('rejects negative numbers', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        pricePerNightXaf: -100,
      });
      expect(result.success).toBe(false);
    });

    it('rejects non-integer numbers', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        pricePerNightXaf: 25000.5,
      });
      expect(result.success).toBe(false);
    });

    it('accepts large positive integers', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        pricePerNightXaf: 2_000_000,
      });
      expect(result.success).toBe(true);
    });
  });

  describe('propertyType', () => {
    for (const t of PROPERTY_TYPES) {
      it(`accepts ${t}`, () => {
        const result = createPropertyInputSchema.safeParse({
          ...validInput,
          propertyType: t,
        });
        expect(result.success).toBe(true);
      });
    }

    it('rejects an unknown propertyType', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        propertyType: 'MANSION',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join('.'));
        expect(paths).toContain('propertyType');
      }
    });
  });

  describe('ownerId', () => {
    it('rejects a non-UUID string', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        ownerId: 'not-a-uuid',
      });
      expect(result.success).toBe(false);
      if (!result.success) {
        const paths = result.error.issues.map((i) => i.path.join('.'));
        expect(paths).toContain('ownerId');
      }
    });

    it('rejects an empty string', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        ownerId: '',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('length boundaries', () => {
    it('rejects an empty name (after trim)', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        name: '   ',
      });
      expect(result.success).toBe(false);
    });

    it('rejects a name longer than 120 chars', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        name: 'a'.repeat(121),
      });
      expect(result.success).toBe(false);
    });

    it('accepts a name exactly 120 chars', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        name: 'a'.repeat(120),
      });
      expect(result.success).toBe(true);
    });

    it('rejects a city longer than 80 chars', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        city: 'a'.repeat(81),
      });
      expect(result.success).toBe(false);
    });

    it('rejects a description longer than 2000 chars', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        description: 'a'.repeat(2001),
      });
      expect(result.success).toBe(false);
    });

    it('accepts a description exactly 2000 chars', () => {
      const result = createPropertyInputSchema.safeParse({
        ...validInput,
        description: 'a'.repeat(2000),
      });
      expect(result.success).toBe(true);
    });
  });
});
