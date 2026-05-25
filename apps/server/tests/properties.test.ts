import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/app';
import { prisma } from '../src/prisma';

const validBody = {
  name: 'Sunrise Guest House',
  city: 'Douala',
  pricePerNightXaf: 25000,
  propertyType: 'GUEST_HOUSE' as const,
  description: 'Quiet 6-room villa near Bonanjo.',
  ownerId: '11111111-1111-4111-8111-111111111111',
};

const ISO_8601 = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const EXPECTED_PROPERTY_KEYS = [
  'id',
  'name',
  'city',
  'pricePerNightXaf',
  'propertyType',
  'description',
  'ownerId',
  'createdAt',
  'updatedAt',
].sort();

describe('POST /api/properties', () => {
  it('creates a property and returns 201 with the full entity', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject(validBody);
    expect(res.body.id).toMatch(UUID);
    expect(res.body.createdAt).toMatch(ISO_8601);
    expect(res.body.updatedAt).toMatch(ISO_8601);

    const row = await prisma.property.findUnique({ where: { id: res.body.id } });
    expect(row).not.toBeNull();
    expect(row?.name).toBe(validBody.name);
    expect(row?.pricePerNightXaf).toBe(validBody.pricePerNightXaf);
  });

  it('rejects a missing required field with 400 and a field map', async () => {
    const { name: _omit, ...withoutName } = validBody;
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send(withoutName);

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields).toHaveProperty('name');

    const count = await prisma.property.count();
    expect(count).toBe(0);
  });

  it('rejects a zero price with 400 and fields.pricePerNightXaf', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send({ ...validBody, pricePerNightXaf: 0 });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('pricePerNightXaf');
  });

  it('rejects a negative price with 400 and fields.pricePerNightXaf', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send({ ...validBody, pricePerNightXaf: -100 });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('pricePerNightXaf');
  });

  it('rejects an unknown propertyType with 400 and fields.propertyType', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send({ ...validBody, propertyType: 'MANSION' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('propertyType');
  });

  it('rejects a malformed ownerId with 400 and fields.ownerId', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send({ ...validBody, ownerId: 'not-a-uuid' });

    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty('ownerId');
  });

  it('rejects malformed JSON with 400 and code VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send('{not json');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('leaves no row in the DB on validation failure', async () => {
    await request(app)
      .post('/api/properties')
      .set('Content-Type', 'application/json')
      .send({ ...validBody, pricePerNightXaf: -1 });

    const count = await prisma.property.count();
    expect(count).toBe(0);
  });

  it('truncates between tests (no leftover row from prior test)', async () => {
    const count = await prisma.property.count();
    expect(count).toBe(0);
  });
});

describe('GET /api/properties', () => {
  it('returns an empty array and 200 when no rows exist', async () => {
    const res = await request(app).get('/api/properties');

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('returns properties newest first', async () => {
    const a = await prisma.property.create({
      data: { ...validBody, name: 'Alpha' },
    });
    // Stagger createdAt so ordering is unambiguous
    await new Promise((r) => setTimeout(r, 5));
    const b = await prisma.property.create({
      data: { ...validBody, name: 'Bravo' },
    });
    await new Promise((r) => setTimeout(r, 5));
    const c = await prisma.property.create({
      data: { ...validBody, name: 'Charlie' },
    });

    const res = await request(app).get('/api/properties');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(3);
    expect(res.body.map((p: { id: string }) => p.id)).toEqual([c.id, b.id, a.id]);
  });

  it('returns each row with exactly the Property fields', async () => {
    await prisma.property.create({ data: validBody });

    const res = await request(app).get('/api/properties');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(Object.keys(res.body[0]).sort()).toEqual(EXPECTED_PROPERTY_KEYS);
    expect(res.body[0].createdAt).toMatch(ISO_8601);
    expect(res.body[0].updatedAt).toMatch(ISO_8601);
  });
});

describe('GET /api/properties/:id', () => {
  it('returns 200 and the property for an existing id', async () => {
    const row = await prisma.property.create({ data: validBody });

    const res = await request(app).get(`/api/properties/${row.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ ...validBody, id: row.id });
    expect(Object.keys(res.body).sort()).toEqual(EXPECTED_PROPERTY_KEYS);
  });

  it('returns 404 for a well-formed UUID with no row', async () => {
    const missingId = '22222222-2222-4222-8222-222222222222';

    const res = await request(app).get(`/api/properties/${missingId}`);

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(typeof res.body.error.message).toBe('string');
  });

  it('returns 400 for a malformed id', async () => {
    const res = await request(app).get('/api/properties/not-a-uuid');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(typeof res.body.error.message).toBe('string');
  });
});
