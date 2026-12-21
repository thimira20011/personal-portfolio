import { describe, expect, it, vi } from 'vitest';
import { app } from './index';

function createMockDb() {
  const counters = new Map<string, { value: number; updated_at: string }>([
    ['desk_coffee', { value: 4, updated_at: '2026-12-22T00:00:00Z' }],
  ]);
  const rateLimits = new Map<string, { count: number; reset_at: number }>();
  const cache = new Map<string, { payload: string; expires_at: number }>();
  const pings: Array<Record<string, unknown>> = [];
  const messages: Array<Record<string, unknown>> = [];

  const prepare = (sql: string) => {
    let params: unknown[] = [];
    const stmt = {
      bind(...args: unknown[]) {
        params = args;
        return stmt;
      },
      async first<T>() {
        if (sql.includes('FROM counters')) {
          const row = counters.get(String(params[0]));
          return (row ?? null) as T;
        }
        if (sql.includes('INSERT INTO counters')) {
          const cur = counters.get('desk_coffee')?.value ?? 0;
          const next = { value: cur + 1, updated_at: String(params[0]) };
          counters.set('desk_coffee', next);
          return next as T;
        }
        if (sql.includes('FROM rate_limits')) {
          return (rateLimits.get(String(params[0])) ?? null) as T;
        }
        if (sql.includes('FROM kv_cache')) {
          return (cache.get(String(params[0])) ?? null) as T;
        }
        if (sql.includes('INSERT INTO visitor_pings')) {
          const entry = {
            id: pings.length + 1,
            city: params[0],
            country: params[1],
            region: params[2],
            colo: params[3],
            lat: params[4],
            lon: params[5],
            created_at: params[6],
          };
          pings.unshift(entry);
          return entry as T;
        }
        if (sql.includes('COUNT(DISTINCT country)')) {
          const countries = new Set(pings.map((p) => p.country)).size;
          return { total: pings.length, countries } as T;
        }
        if (sql.includes('INSERT INTO contact_messages')) {
          const msg = {
            id: messages.length + 1,
            name: params[0],
            email: params[1],
            topic: params[2],
            message: params[3],
            created_at: params[6],
          };
          messages.push(msg);
          return { id: msg.id, created_at: msg.created_at } as T;
        }
        return null as T;
      },
      async all<T>() {
        if (sql.includes('FROM visitor_pings')) {
          return { results: pings as T[] };
        }
        return { results: [] as T[] };
      },
      async run() {
        if (sql.includes('INSERT INTO rate_limits')) {
          rateLimits.set(String(params[0]), { count: 1, reset_at: Number(params[1]) });
        } else if (sql.includes('UPDATE rate_limits')) {
          const cur = rateLimits.get(String(params[0]));
          if (cur) cur.count += 1;
        } else if (sql.includes('INSERT INTO kv_cache')) {
          cache.set(String(params[0]), { payload: String(params[1]), expires_at: Number(params[2]) });
        }
        return { success: true };
      },
    };
    return stmt;
  };

  return { prepare } as unknown as D1Database;
}

function createEnv(overrides: Partial<Env> = {}): Env {
  return {
    DB: createMockDb(),
    AI: {
      run: vi.fn().mockResolvedValue({
        response: 'Thimira built NearU with .NET 10, SignalR, PostGIS, and Redis across AWS ECS.',
      }),
    } as unknown as Ai,
    ALLOWED_ORIGINS: 'https://www.thimira.tech,https://thimira.tech,http://localhost:3000,http://127.0.0.1:3000,http://127.0.0.1:4173',
    GITHUB_USERNAME: 'thimira20011',
    MEDIUM_USERNAME: 'tnirajaya2001',
    DEMO_PROBE_URL: 'https://nearusab.me',
    AI_MODEL: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    CONTACT_FROM_EMAIL: 'Thimira Portfolio <contact@thimira.tech>',
    CONTACT_TO_EMAIL: 'tnirajaya2001@gmail.com',
    ...overrides,
  };
}

const mockCtx = {
  waitUntil: vi.fn(),
  passThroughOnException: vi.fn(),
  props: {},
} as unknown as ExecutionContext;

describe('thimira-portfolio-api worker', () => {
  it('serves HTML docs and OpenAPI JSON', async () => {
    const env = createEnv();
    const docsRes = await app.fetch(new Request('https://api.thimira.tech/docs'), env, mockCtx);
    expect(docsRes.status).toBe(200);
    expect(await docsRes.text()).toContain('api.thimira.tech');

    const specRes = await app.fetch(new Request('https://api.thimira.tech/openapi.json'), env, mockCtx);
    expect(specRes.status).toBe(200);
    const spec = (await specRes.json()) as { openapi: string; paths: Record<string, unknown> };
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.paths['/api/ask']).toBeDefined();
  });

  it('reads and atomically increments the shared coffee counter', async () => {
    const env = createEnv();
    const getRes = await app.fetch(new Request('https://api.thimira.tech/api/desk/coffee'), env, mockCtx);
    expect(getRes.status).toBe(200);
    expect((await getRes.json()) as { count: number }).toMatchObject({ count: 4 });

    const postRes = await app.fetch(
      new Request('https://api.thimira.tech/api/desk/coffee', { method: 'POST' }),
      env,
      mockCtx
    );
    expect(postRes.status).toBe(200);
    expect((await postRes.json()) as { count: number }).toMatchObject({ count: 5 });
  });

  it('records anonymous city pings and enforces per-IP rate limiting', async () => {
    const env = createEnv();
    const req = new Request('https://api.thimira.tech/api/pings', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '203.0.113.10' },
    });
    const first = await app.fetch(req, env, mockCtx);
    expect(first.status).toBe(200);
    const body = (await first.json()) as { recorded: boolean; stats: { total: number } };
    expect(body.recorded).toBe(true);
    expect(body.stats.total).toBe(1);

    const second = await app.fetch(
      new Request('https://api.thimira.tech/api/pings', {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '203.0.113.10' },
      }),
      env,
      mockCtx
    );
    expect(second.status).toBe(429);
  });

  it('answers grounded recruiter questions via Workers AI with citations', async () => {
    const env = createEnv();
    const res = await app.fetch(
      new Request('https://api.thimira.tech/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://www.thimira.tech' },
        body: JSON.stringify({ question: 'Tell me about Thimira’s .NET and PostGIS work' }),
      }),
      env,
      mockCtx
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('https://www.thimira.tech');
    const data = (await res.json()) as { answer: string; source: string; citations: Array<{ target: string }> };
    expect(data.source).toBe('workers-ai');
    expect(data.answer).toContain('NearU');
    expect(data.citations.some((c) => c.target === '#project-title-1')).toBe(true);
  });

  it('validates invalid ask payloads cleanly', async () => {
    const env = createEnv();
    const res = await app.fetch(
      new Request('https://api.thimira.tech/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'hi' }),
      }),
      env,
      mockCtx
    );
    expect(res.status).toBe(400);
  });

  it('persists valid contact inquiries to D1 and silently ignores honeypot bots', async () => {
    const env = createEnv();
    const okRes = await app.fetch(
      new Request('https://api.thimira.tech/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://www.thimira.tech' },
        body: JSON.stringify({
          name: 'Alex Recruiter',
          email: 'alex@example.com',
          topic: 'Internship Opportunity',
          message: 'Would love to schedule an internship interview next week.',
          website: '',
        }),
      }),
      env,
      mockCtx
    );
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toMatchObject({ ok: true, id: 1, topic: 'Internship Opportunity' });

    const botRes = await app.fetch(
      new Request('https://api.thimira.tech/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Spam Bot',
          email: 'bot@spam.example',
          message: 'Buy crypto now',
          website: 'https://spam.example',
        }),
      }),
      env,
      mockCtx
    );
    expect(botRes.status).toBe(200);
    expect(await botRes.json()).toMatchObject({ ok: true, id: 0 });
  });

  it('rejects malformed contact emails', async () => {
    const env = createEnv();
    const badRes = await app.fetch(
      new Request('https://api.thimira.tech/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test User', email: 'not-an-email', message: 'Hello there!' }),
      }),
      env,
      mockCtx
    );
    expect(badRes.status).toBe(400);
  });
});
