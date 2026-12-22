import { afterEach, describe, expect, it, vi } from 'vitest';
import { app, decodeXmlEntities, deterministicFallbackAnswer, parseMediumRss } from './index';
import { extractCitations } from './profileContext';

function createMockDb(options: { failQueries?: boolean } = {}) {
  const counters = new Map<string, { value: number; updated_at: string }>([
    ['desk_coffee', { value: 4, updated_at: '2026-12-22T00:00:00Z' }],
  ]);
  const rateLimits = new Map<string, { count: number; reset_at: number }>();
  const cache = new Map<string, { payload: string; expires_at: number }>();
  const pings: Array<Record<string, unknown>> = [];
  const messages: Array<Record<string, unknown>> = [];

  const prepare = (sql: string) => {
    let params: unknown[] = [];
    const executeFirst = async <T>(): Promise<T> => {
      if (options.failQueries) throw new Error('Simulated D1 outage');
      if (sql.includes('FROM counters')) {
        const key = sql.includes('visitor_pings_total') ? 'visitor_pings_total' : String(params[0]);
        return ((counters.get(key) ?? null) as unknown) as T;
      }
      if (sql.includes('INSERT INTO counters')) {
        const key = sql.includes('visitor_pings_total') ? 'visitor_pings_total' : 'desk_coffee';
        const cur = counters.get(key)?.value ?? 0;
        const next = { value: cur + 1, updated_at: String(params[0]) };
        counters.set(key, next);
        return (next as unknown) as T;
      }
      if (sql.includes('INSERT INTO rate_limits')) {
        const bucket = String(params[0]);
        const nextReset = Number(params[1]);
        const now = Number(params[2]);
        const cur = rateLimits.get(bucket);
        const updated =
          !cur || cur.reset_at <= now
            ? { count: 1, reset_at: nextReset }
            : { count: cur.count + 1, reset_at: cur.reset_at };
        rateLimits.set(bucket, updated);
        return (updated as unknown) as T;
      }
      if (sql.includes('FROM kv_cache')) {
        return ((cache.get(String(params[0])) ?? null) as unknown) as T;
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
        return (entry as unknown) as T;
      }
      if (sql.includes('COUNT(DISTINCT country)')) {
        const countries = new Set(pings.map((p) => p.country)).size;
        return ({ total: pings.length, countries } as unknown) as T;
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
        return ({ id: msg.id, created_at: msg.created_at } as unknown) as T;
      }
      return null as T;
    };

    const executeAll = async <T>() => {
      if (options.failQueries) throw new Error('Simulated D1 outage');
      if (sql.includes('FROM visitor_pings') && sql.includes('ORDER BY')) {
        return { results: pings as T[] };
      }
      if (sql.includes('COUNT(DISTINCT country)') || sql.includes('FROM counters')) {
        const row = await executeFirst<T>();
        return { results: row ? [row] : [] };
      }
      return { results: [] as T[] };
    };

    const stmt = {
      bind(...args: unknown[]) {
        params = args;
        return stmt;
      },
      first: executeFirst,
      all: executeAll,
      async run() {
        if (options.failQueries) throw new Error('Simulated D1 outage');
        if (sql.includes('INSERT INTO kv_cache')) {
          cache.set(String(params[0]), { payload: String(params[1]), expires_at: Number(params[2]) });
        }
        return { success: true };
      },
    };
    return stmt;
  };

  const batch = async (stmts: Array<{ all: () => Promise<{ results: unknown[] }> }>) =>
    Promise.all(stmts.map((s) => s.all()));

  return { prepare, batch, _cache: cache, _messages: messages } as unknown as D1Database & {
    _cache: Map<string, { payload: string; expires_at: number }>;
    _messages: Array<Record<string, unknown>>;
  };
}

function createEnv(overrides: Partial<Env> = {}): Env {
  return {
    DB: createMockDb(),
    AI: {
      run: vi.fn().mockResolvedValue({
        response: 'Thimira built NearU with .NET 10, SignalR, PostGIS, Redis, and AWS Lightsail.',
      }),
    } as unknown as Ai,
    ALLOWED_ORIGINS: 'https://www.thimira.tech,https://thimira.tech',
    GITHUB_USERNAME: 'thimira20011',
    MEDIUM_USERNAME: 'tnirajaya2001',
    DEMO_PROBE_URL: 'https://nearusab.me',
    AI_MODEL: '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    CONTACT_FROM_EMAIL: 'Thimira Portfolio <contact@thimira.tech>',
    CONTACT_TO_EMAIL: 'tnirajaya2001@gmail.com',
    ...overrides,
  };
}

function createMockCtx() {
  const tasks: Promise<unknown>[] = [];
  return {
    waitUntil: vi.fn((p: Promise<unknown>) => {
      tasks.push(p);
    }),
    passThroughOnException: vi.fn(),
    props: {},
    flush: () => Promise.allSettled(tasks),
  } as unknown as ExecutionContext & { flush: () => Promise<unknown> };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('thimira-portfolio-api worker', () => {
  it('serves HTML docs with strict SHA-256 CSP, OpenAPI JSON without honeypot, and robots.txt', async () => {
    const env = createEnv();
    const ctx = createMockCtx();

    const docsRes = await app.fetch(new Request('https://api.thimira.tech/docs'), env, ctx);
    expect(docsRes.status).toBe(200);
    expect(docsRes.headers.get('Content-Security-Policy')).toContain("script-src 'sha256-");
    expect(docsRes.headers.get('X-Frame-Options')).toBe('DENY');
    const html = await docsRes.text();
    expect(html).not.toContain('onclick=');
    expect(html).toContain('data-try-path="/api/health"');

    const specRes = await app.fetch(new Request('https://api.thimira.tech/openapi.json'), env, ctx);
    expect(specRes.status).toBe(200);
    const specText = await specRes.text();
    expect(specText).not.toContain('"website"');
    expect(specText).toContain('"Internship Opportunity"');

    const robotsRes = await app.fetch(new Request('https://api.thimira.tech/robots.txt'), env, ctx);
    expect(robotsRes.status).toBe(200);
    expect(await robotsRes.text()).toContain('Disallow: /api/');
  });

  it('returns HTTP 503 cleanly on /api/health when D1 fails instead of crashing with 500', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    const env = createEnv({ DB: createMockDb({ failQueries: true }) });
    const ctx = createMockCtx();

    const res = await app.fetch(new Request('https://api.thimira.tech/api/health'), env, ctx);
    expect(res.status).toBe(503);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const body = (await res.json()) as { ok: boolean; database: { ok: boolean } };
    expect(body.ok).toBe(false);
    expect(body.database.ok).toBe(false);
  });

  it('blocks disallowed cross-origin POST requests with 403 and non-JSON payloads with 415', async () => {
    const env = createEnv();
    const ctx = createMockCtx();

    const evilOrigin = await app.fetch(
      new Request('https://api.thimira.tech/api/ask', {
        method: 'POST',
        headers: { Origin: 'https://evil.example', 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: 'Tell me about NearU' }),
      }),
      env,
      ctx
    );
    expect(evilOrigin.status).toBe(403);

    const wrongCt = await app.fetch(
      new Request('https://api.thimira.tech/api/ask', {
        method: 'POST',
        headers: { Origin: 'https://www.thimira.tech', 'Content-Type': 'text/plain' },
        body: '{"question":"Tell me about NearU"}',
      }),
      env,
      ctx
    );
    expect(wrongCt.status).toBe(415);

    const oversized = await app.fetch(
      new Request('https://api.thimira.tech/api/contact', {
        method: 'POST',
        headers: { Origin: 'https://www.thimira.tech', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'A', email: 'a@b.co', message: 'x'.repeat(9000) }),
      }),
      env,
      ctx
    );
    expect(oversized.status).toBe(413);
  });

  it('reads and atomically increments the shared coffee counter', async () => {
    const env = createEnv();
    const ctx = createMockCtx();
    const getRes = await app.fetch(new Request('https://api.thimira.tech/api/desk/coffee'), env, ctx);
    expect(getRes.status).toBe(200);
    expect((await getRes.json()) as { count: number }).toMatchObject({ count: 4 });

    const postRes = await app.fetch(
      new Request('https://api.thimira.tech/api/desk/coffee', {
        method: 'POST',
        headers: { Origin: 'https://www.thimira.tech' },
      }),
      env,
      ctx
    );
    expect(postRes.status).toBe(200);
    expect((await postRes.json()) as { count: number }).toMatchObject({ count: 5 });
  });

  it('records anonymous city pings and enforces atomic per-IP rate limiting with Retry-After', async () => {
    const env = createEnv();
    const ctx = createMockCtx();
    const first = await app.fetch(
      new Request('https://api.thimira.tech/api/pings', {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '203.0.113.10', Origin: 'https://www.thimira.tech' },
      }),
      env,
      ctx
    );
    expect(first.status).toBe(200);
    const firstBody = (await first.json()) as { recorded: boolean; stats: { total: number } };
    expect(firstBody.recorded).toBe(true);
    expect(firstBody.stats.total).toBe(1);

    const second = await app.fetch(
      new Request('https://api.thimira.tech/api/pings', {
        method: 'POST',
        headers: { 'CF-Connecting-IP': '203.0.113.10', Origin: 'https://www.thimira.tech' },
      }),
      env,
      ctx
    );
    expect(second.status).toBe(429);
    expect(second.headers.get('Retry-After')).not.toBeNull();
  });

  it('matches .NET and C# correctly in citations and deterministic fallback, and caches Workers AI responses', async () => {
    const citations = extractCitations('Summarize Thimira’s .NET & AWS experience', 'C# and .NET 10');
    expect(citations.map((c) => c.label)).toContain('NearU Case Study');
    expect(citations.map((c) => c.label)).toContain('DevOps Résumé (PDF)');
    expect(deterministicFallbackAnswer('Tell me about his .NET and C# work')).toContain('NearU');

    const env = createEnv();
    const ctx = createMockCtx();
    const askReq = () =>
      new Request('https://api.thimira.tech/api/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.20',
          Origin: 'https://www.thimira.tech',
        },
        body: JSON.stringify({ question: 'Summarize Thimira’s .NET & AWS experience' }),
      });

    const firstRes = await app.fetch(askReq(), env, ctx);
    expect(firstRes.status).toBe(200);
    await ctx.flush();

    const secondRes = await app.fetch(askReq(), env, ctx);
    expect(secondRes.status).toBe(200);
    const secondBody = (await secondRes.json()) as { cached?: boolean; source: string };
    expect(secondBody.cached).toBe(true);
    expect(env.AI.run).toHaveBeenCalledTimes(1);
  });

  it('persists valid contact inquiries with opaque ref token and silently ignores honeypot bots', async () => {
    const env = createEnv();
    const ctx = createMockCtx();

    const validRes = await app.fetch(
      new Request('https://api.thimira.tech/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.30',
          Origin: 'https://www.thimira.tech',
        },
        body: JSON.stringify({
          name: 'Hiring\r\nManager',
          email: 'recruiter@company.com',
          topic: 'Internship Opportunity',
          message: 'We would love to interview you for our backend internship.',
          website: '',
        }),
      }),
      env,
      ctx
    );
    expect(validRes.status).toBe(200);
    const validBody = (await validRes.json()) as { ok: boolean; ref: string; id?: number; topic: string };
    expect(validBody.ok).toBe(true);
    expect(validBody.ref).toMatch(/^THM-[A-F0-9]{8}$/);
    expect(validBody.id).toBeUndefined();
    expect(validBody.topic).toBe('Internship Opportunity');

    const botRes = await app.fetch(
      new Request('https://api.thimira.tech/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '203.0.113.31',
          Origin: 'https://www.thimira.tech',
        },
        body: JSON.stringify({
          name: 'Bot',
          email: 'bot@spam.example',
          message: 'Spam message',
          website: 'https://spam.example',
        }),
      }),
      env,
      ctx
    );
    expect(botRes.status).toBe(200);
    expect((env.DB as unknown as { _messages: unknown[] })._messages).toHaveLength(1);
  });

  it('decodes numeric XML entities and rejects non-medium/javascript URLs in Medium RSS', () => {
    expect(decodeXmlEntities('Green Coding isn&#8217;t Charity &#x2014; It&apos;s Engineering')).toBe(
      "Green Coding isn’t Charity — It's Engineering"
    );
    const xml = `
      <rss><channel>
        <item><title>Safe Post</title><link>https://medium.com/@tnirajaya2001/post-1234567890ab</link><pubDate>Mon, 21 Dec 2026 10:00:00 GMT</pubDate></item>
        <item><title>Evil XSS</title><link>javascript:alert(1)</link></item>
        <item><title>Wrong Host</title><link>https://evil.example/phish</link></item>
      </channel></rss>
    `;
    const parsed = parseMediumRss(xml);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].title).toBe('Safe Post');
  });

  it('serves stale-while-revalidate on /api/activity and avoids poisoning cache when all upstreams fail', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Upstream network down'));
    const env = createEnv();
    const ctx = createMockCtx();

    const failRes = await app.fetch(new Request('https://api.thimira.tech/api/activity'), env, ctx);
    expect(failRes.status).toBe(502);

    const dbWithCache = env.DB as unknown as { _cache: Map<string, { payload: string; expires_at: number }> };
    dbWithCache._cache.set('github_medium_activity_v1', {
      payload: JSON.stringify({
        fetchedAt: '2026-12-21T00:00:00Z',
        github: { username: 'thimira20011', publicRepos: 56, followers: 5, latestPush: null, recentRepos: [] },
        medium: { username: 'tnirajaya2001', articles: [] },
      }),
      expires_at: Date.now() - 1000,
    });

    const staleRes = await app.fetch(new Request('https://api.thimira.tech/api/activity'), env, ctx);
    expect(staleRes.status).toBe(200);
    const staleBody = (await staleRes.json()) as { cache: string; github: { publicRepos: number } };
    expect(staleBody.cache).toBe('stale');
    expect(staleBody.github.publicRepos).toBe(56);
    await ctx.flush();
    // Stale cache must remain intact, not overwritten with empty data!
    expect(JSON.parse(dbWithCache._cache.get('github_medium_activity_v1')!.payload).github.publicRepos).toBe(56);
  });
});
