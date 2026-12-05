import { pino } from 'pino';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.ts';
import { loadEnv } from '../../src/config/env.ts';

const buildApp = (overrides: NodeJS.ProcessEnv = {}) =>
  createApp(loadEnv({ NODE_ENV: 'test', ...overrides }), pino({ level: 'silent' }));

const loan = { amount: 100_000, rate: 12, tenure: 1, tenureUnit: 'years' };

describe('POST /api/v1/emi', () => {
  const app = buildApp();
  const post = () => request(app).post('/api/v1/emi');

  it('returns the EMI summary', async () => {
    const res = await post().send(loan).expect(200);
    expect(res.body).toMatchObject({ months: 12, emi: 8884.88 });
    expect(res.headers).toHaveProperty('x-request-id');
  });

  it('returns an amortization schedule', async () => {
    const res = await request(app).post('/api/v1/emi/schedule').send(loan).expect(200);
    expect((res.body as { schedule: unknown[] }).schedule).toHaveLength(12);
    await request(app).post('/api/v1/emi/schedule').send({}).expect(422);
  });

  it('reports every invalid field at once', async () => {
    const res = await post()
      .send({ ...loan, amount: 1, tenure: 1.1 })
      .expect(422);
    expect(res.body).toMatchObject({ error: { code: 'VALIDATION_FAILED' } });
    expect(Object.keys((res.body as { error: { details: object } }).error.details)).toEqual([
      'amount',
      'tenure',
    ]);
  });

  it('rejects unknown fields and non-objects', async () => {
    await post()
      .send({ ...loan, admin: true })
      .expect(422);
    await post().send([]).expect(422);
  });

  it('rejects malformed, oversized and non-JSON bodies', async () => {
    await post().type('json').send('{bad').expect(400);
    await post().type('json').send('x'.repeat(2_000)).expect(413);
    await post().type('text').send('hello').expect(415);
  });

  it('keeps a safe caller request ID and replaces an unsafe one', async () => {
    const kept = await post().set('x-request-id', 'abc-123').send(loan);
    const replaced = await post().set('x-request-id', 'a b<script>').send(loan);
    expect(kept.headers['x-request-id']).toBe('abc-123');
    expect(replaced.headers['x-request-id']).not.toContain('script');
  });
});

describe('platform', () => {
  it('serves health and docs', async () => {
    const app = buildApp();
    await request(app).get('/health').expect(200);
    await request(app).get('/docs/').expect(200);
    const spec = await request(app).get('/openapi.json').expect(200);
    expect(spec.body).toHaveProperty('openapi', '3.1.0');
  });

  it('protects the docs with a password', async () => {
    const app = buildApp({ NODE_ENV: 'production', DOCS_PASSWORD: 'test-secret' });

    for (const path of ['/docs/', '/docs/swagger-ui-init.js', '/openapi.json']) {
      const denied = await request(app).get(path).expect(401);
      expect(denied.headers['www-authenticate']).toContain('Basic');
      await request(app).get(path).auth('any', 'wrong').expect(401);
      await request(app).get(path).auth('any', 'test-secret').expect(200);
    }
    await request(app).get('/health').expect(200);
  });

  it('hides the docs in production when no password is set', async () => {
    const app = buildApp({ NODE_ENV: 'production' });
    await request(app).get('/docs/').expect(404);
    await request(app).get('/openapi.json').expect(404);
  });

  it('slows password guessing', async () => {
    const app = buildApp({ DOCS_PASSWORD: 'test-secret' });
    for (let attempt = 0; attempt < 20; attempt++) await request(app).get('/openapi.json');
    await request(app).get('/openapi.json').expect(429);
  });

  it('returns a JSON 404', async () => {
    const res = await request(buildApp()).get('/api/nope').expect(404);
    expect(res.body).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });

  it('rate limits the API', async () => {
    const app = buildApp({ RATE_LIMIT_MAX: '1' });
    await request(app).post('/api/v1/emi').send(loan).expect(200);
    await request(app).post('/api/v1/emi').send(loan).expect(429);
  });

  it('allows only configured CORS origins', async () => {
    const app = buildApp({ CORS_ORIGINS: 'https://ui.example' });
    const allowed = await request(app).options('/api/v1/emi').set('Origin', 'https://ui.example');
    const denied = await request(app).options('/api/v1/emi').set('Origin', 'https://evil.example');
    expect(allowed.headers['access-control-allow-origin']).toBe('https://ui.example');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('serves only the configured origin', async () => {
    const app = buildApp({ CORS_ORIGINS: 'https://ui.example/' });
    const post = () => request(app).post('/api/v1/emi').send(loan);

    await post().set('Origin', 'https://ui.example').expect(200);
    await post().set('Origin', 'https://evil.example').expect(403);
    const missing = await post().expect(403);
    expect(missing.body).toMatchObject({ error: { code: 'ORIGIN_NOT_ALLOWED' } });
  });

  it('fails closed in production without an allow list', async () => {
    const app = buildApp({ NODE_ENV: 'production' });
    await request(app)
      .post('/api/v1/emi')
      .set('Origin', 'https://ui.example')
      .send(loan)
      .expect(403);
  });

  it('refuses to start with a bad environment', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow('Invalid environment');
  });
});
