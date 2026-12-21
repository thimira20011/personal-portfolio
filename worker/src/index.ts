import { OPENAPI_SPEC, renderDocsHtml } from './openapi';
import { extractCitations, THIMIRA_PROFILE_CONTEXT } from './profileContext';

const ACTIVITY_CACHE_KEY = 'github_medium_activity_v1';
const DEMO_PROBE_CACHE_KEY = 'nearu_demo_probe_v1';
const ACTIVITY_TTL_MS = 10 * 60 * 1000;
const DEMO_PROBE_TTL_MS = 5 * 60 * 1000;
const MAX_STORED_PINGS = 60;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ALLOWED_TOPICS = new Set([
  'Internship Opportunity',
  'Project Collaboration',
  'Technical Question',
  'General',
]);

interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

interface DemoProbe {
  url: string;
  ok: boolean;
  status: number | null;
  latencyMs: number | null;
  checkedAt: string;
}

interface ActivityPayload {
  fetchedAt: string;
  github: {
    username: string;
    publicRepos: number | null;
    followers: number | null;
    latestPush: {
      repo: string;
      message: string;
      createdAt: string;
      url: string;
    } | null;
    recentRepos: Array<{
      name: string;
      language: string | null;
      stars: number;
      pushedAt: string;
      url: string;
    }>;
  };
  medium: {
    username: string;
    articles: Array<{
      title: string;
      url: string;
      publishedAt: string;
    }>;
  };
}

function logInfo(event: string, fields: Record<string, unknown> = {}) {
  console.log(JSON.stringify({ level: 'info', event, ts: new Date().toISOString(), ...fields }));
}

function logError(event: string, error: unknown, fields: Record<string, unknown> = {}) {
  console.error(
    JSON.stringify({
      level: 'error',
      event,
      ts: new Date().toISOString(),
      error: error instanceof Error ? error.message : String(error),
      ...fields,
    })
  );
}

function colomboTime(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '--:--';
  }
}

function buildCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (!origin) {
    headers['Access-Control-Allow-Origin'] = '*';
    return headers;
  }
  const allowed = String(env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((item: string) => item.trim())
    .filter(Boolean);
  if (allowed.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders },
  });
}

async function hashClientBucket(request: Request, scope: string): Promise<string> {
  const rawIp =
    request.headers.get('CF-Connecting-IP') ||
    request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
    'local-dev';
  const input = new TextEncoder().encode(`thimira-portfolio:${scope}:${rawIp}`);
  const digest = await crypto.subtle.digest('SHA-256', input);
  const hex = Array.from(new Uint8Array(digest))
    .slice(0, 12)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${scope}:${hex}`;
}

async function checkRateLimit(
  db: D1Database,
  bucket: string,
  limit: number,
  windowSeconds: number
): Promise<RateLimitResult> {
  const now = Math.floor(Date.now() / 1000);
  const resetAt = now + windowSeconds;
  const existing = await db
    .prepare('SELECT count, reset_at FROM rate_limits WHERE bucket = ?')
    .bind(bucket)
    .first<{ count: number; reset_at: number }>();

  if (!existing || existing.reset_at <= now) {
    await db
      .prepare(
        'INSERT INTO rate_limits (bucket, count, reset_at) VALUES (?, 1, ?) ON CONFLICT(bucket) DO UPDATE SET count = 1, reset_at = excluded.reset_at'
      )
      .bind(bucket, resetAt)
      .run();
    return { allowed: true, remaining: Math.max(0, limit - 1), resetAt };
  }

  if (existing.count >= limit) {
    return { allowed: false, remaining: 0, resetAt: existing.reset_at };
  }

  await db
    .prepare('UPDATE rate_limits SET count = count + 1 WHERE bucket = ?')
    .bind(bucket)
    .run();
  return {
    allowed: true,
    remaining: Math.max(0, limit - (existing.count + 1)),
    resetAt: existing.reset_at,
  };
}

async function readCache<T>(db: D1Database, key: string): Promise<{ data: T; fresh: boolean } | null> {
  const row = await db
    .prepare('SELECT payload, expires_at FROM kv_cache WHERE key = ?')
    .bind(key)
    .first<{ payload: string; expires_at: number }>();
  if (!row) return null;
  try {
    return { data: JSON.parse(row.payload) as T, fresh: row.expires_at > Date.now() };
  } catch {
    return null;
  }
}

async function writeCache(db: D1Database, key: string, value: unknown, ttlMs: number): Promise<void> {
  const expiresAt = Date.now() + ttlMs;
  await db
    .prepare(
      'INSERT INTO kv_cache (key, payload, expires_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET payload = excluded.payload, expires_at = excluded.expires_at'
    )
    .bind(key, JSON.stringify(value), expiresAt)
    .run();
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

function parseMediumRss(xml: string, limit = 5): Array<{ title: string; url: string; publishedAt: string }> {
  const items: Array<{ title: string; url: string; publishedAt: string }> = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match: RegExpExecArray | null;
  while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
    const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    if (titleMatch && linkMatch) {
      items.push({
        title: decodeXmlEntities(titleMatch[1]),
        url: decodeXmlEntities(linkMatch[1]),
        publishedAt: dateMatch ? decodeXmlEntities(dateMatch[1]) : '',
      });
    }
  }
  return items;
}

async function fetchLiveActivity(env: Env): Promise<ActivityPayload> {
  const ghUser = env.GITHUB_USERNAME || 'thimira20011';
  const mediumUser = env.MEDIUM_USERNAME || 'tnirajaya2001';
  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'thimira-portfolio-api/1.0 (+https://www.thimira.tech)',
  };

  const [profileRes, reposRes, eventsRes, mediumRes] = await Promise.allSettled([
    fetch(`https://api.github.com/users/${ghUser}`, {
      headers: ghHeaders,
      signal: AbortSignal.timeout(4500),
    }),
    fetch(`https://api.github.com/users/${ghUser}/repos?sort=pushed&per_page=5`, {
      headers: ghHeaders,
      signal: AbortSignal.timeout(4500),
    }),
    fetch(`https://api.github.com/users/${ghUser}/events/public?per_page=10`, {
      headers: ghHeaders,
      signal: AbortSignal.timeout(4500),
    }),
    fetch(`https://medium.com/feed/@${mediumUser}`, {
      headers: { 'User-Agent': 'thimira-portfolio-api/1.0' },
      signal: AbortSignal.timeout(4500),
    }),
  ]);

  let publicRepos: number | null = null;
  let followers: number | null = null;
  if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
    const profile = (await profileRes.value.json()) as { public_repos?: number; followers?: number };
    publicRepos = typeof profile.public_repos === 'number' ? profile.public_repos : null;
    followers = typeof profile.followers === 'number' ? profile.followers : null;
  }

  let recentRepos: ActivityPayload['github']['recentRepos'] = [];
  if (reposRes.status === 'fulfilled' && reposRes.value.ok) {
    const repos = (await reposRes.value.json()) as Array<{
      name: string;
      language: string | null;
      stargazers_count: number;
      pushed_at: string;
      html_url: string;
      fork?: boolean;
    }>;
    recentRepos = repos
      .filter((r) => !r.fork)
      .slice(0, 4)
      .map((r) => ({
        name: r.name,
        language: r.language,
        stars: r.stargazers_count ?? 0,
        pushedAt: r.pushed_at,
        url: r.html_url,
      }));
  }

  let latestPush: ActivityPayload['github']['latestPush'] = null;
  if (eventsRes.status === 'fulfilled' && eventsRes.value.ok) {
    const events = (await eventsRes.value.json()) as Array<{
      type: string;
      created_at: string;
      repo?: { name?: string };
      payload?: { commits?: Array<{ message?: string }> };
    }>;
    const push = events.find((e) => e.type === 'PushEvent' && e.repo?.name);
    if (push && push.repo?.name) {
      const firstCommit = push.payload?.commits?.[0]?.message?.split('\n')[0] || 'Updated repository';
      latestPush = {
        repo: push.repo.name,
        message: firstCommit.slice(0, 110),
        createdAt: push.created_at,
        url: `https://github.com/${push.repo.name}`,
      };
    }
  }

  let articles: ActivityPayload['medium']['articles'] = [];
  if (mediumRes.status === 'fulfilled' && mediumRes.value.ok) {
    const xml = await mediumRes.value.text();
    articles = parseMediumRss(xml, 5);
  }

  return {
    fetchedAt: new Date().toISOString(),
    github: { username: ghUser, publicRepos, followers, latestPush, recentRepos },
    medium: { username: mediumUser, articles },
  };
}

async function probeDemo(url: string): Promise<DemoProbe> {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: AbortSignal.timeout(4000),
    });
    return {
      url,
      ok: res.status >= 200 && res.status < 400,
      status: res.status,
      latencyMs: Date.now() - started,
      checkedAt: new Date().toISOString(),
    };
  } catch {
    return {
      url,
      ok: false,
      status: null,
      latencyMs: null,
      checkedAt: new Date().toISOString(),
    };
  }
}

function deterministicFallbackAnswer(question: string): string {
  const q = question.toLowerCase();
  if (/\b(nearu|ride|signalr|postgis|redis|\.net|dotnet)\b/.test(q)) {
    return 'Thimira leads backend and cloud engineering for NearU, a 4-developer real-time campus ride-sharing platform built on .NET 10, ASP.NET Core (MediatR CQRS), SignalR WebSockets, Redis pub/sub, PostGIS spatial indexing, and AWS ECS Fargate.';
  }
  if (/\b(dynamic island|rust|tauri|win32|wasapi|desktop)\b/.test(q)) {
    return 'Thimira created Windows Dynamic Island (v1.4.0, open-source MIT), a ~8.2 MB native Windows 10 & 11 desktop hub built in Rust, Tauri v2, Win32/WinRT FFI, React 19, and SQLite WAL featuring zero focus theft, browser tab bar protection, WASAPI per-app audio mixing, and OLED care.';
  }
  if (/\b(ayurflow|go\b|golang|gin|security|audit|argon2)\b/.test(q)) {
    return 'On AyurFlow (in development), Thimira is Member A responsible for the Go/Gin API, Argon2id credentials, opaque server sessions, CSRF protection, record-level authorization, transactional PostgreSQL audit writes, and encrypted backup/recovery tooling.';
  }
  if (/\b(gridwalk|ai|agent|jac|hackathon)\b/.test(q)) {
    return 'Thimira built the multi-agent coordination layer for GridWalk AI (Team IGNITE, 1st Runner-Up at AI Hackathon 2026, University of Moratuwa), combining Jac graph modeling and LLM-assisted recovery proposals with deterministic constraint validation.';
  }
  if (/\b(greenops|carbon|roslyn|grafana|azure|observability)\b/.test(q)) {
    return 'GreenOps Intelligence Hub is Thimira’s .NET 10 cloud efficiency engine polling Azure telemetry via BackgroundService + EF Core, calculating Software Carbon Intensity (SCI), analyzing code via Roslyn, and surfacing metrics in Grafana and Prometheus.';
  }
  return 'Thimira Niranjaya Keerthiwansha is an Information Systems undergraduate at SUSL (GPA 3.14) seeking a software engineering internship, with hands-on experience in .NET 10, Go/Gin, AWS ECS/VPC/RDS, PostgreSQL/PostGIS, Redis, SignalR, Docker, and multi-agent AI.';
}

function extractAiText(result: unknown): string {
  if (!result) return '';
  if (typeof result === 'string') return result.trim();
  if (typeof result === 'object') {
    const obj = result as Record<string, unknown>;
    if (typeof obj.response === 'string') return obj.response.trim();
    const choices = obj.choices as Array<{ message?: { content?: string } }> | undefined;
    const content = choices?.[0]?.message?.content;
    if (typeof content === 'string') return content.trim();
  }
  return '';
}

async function notifyContactChannels(
  env: Env,
  record: { id: number; name: string; email: string; topic: string; message: string; location: string }
): Promise<string[]> {
  const delivered: string[] = ['d1'];
  const jobs: Array<Promise<void>> = [];

  if (env.DISCORD_WEBHOOK_URL) {
    jobs.push(
      fetch(env.DISCORD_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({
          embeds: [
            {
              title: `New Portfolio Inquiry (#${record.id}) — ${record.topic}`,
              color: 0xc4f464,
              fields: [
                { name: 'From', value: `${record.name} (${record.email})`, inline: false },
                { name: 'Location', value: record.location, inline: true },
                { name: 'Message', value: record.message.slice(0, 1000), inline: false },
              ],
              timestamp: new Date().toISOString(),
            },
          ],
        }),
      }).then((res) => {
        if (res.ok) delivered.push('discord');
      })
    );
  }

  if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID) {
    const text = [
      `Portfolio Inquiry #${record.id} (${record.topic})`,
      `From: ${record.name} <${record.email}>`,
      `Edge: ${record.location}`,
      '',
      record.message.slice(0, 1200),
    ].join('\n');
    jobs.push(
      fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(4500),
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text }),
      }).then((res) => {
        if (res.ok) delivered.push('telegram');
      })
    );
  }

  if (env.RESEND_API_KEY) {
    const toEmail = env.CONTACT_TO_EMAIL || 'tnirajaya2001@gmail.com';
    const fromEmail = env.CONTACT_FROM_EMAIL || 'Thimira Portfolio <onboarding@resend.dev>';
    jobs.push(
      fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        signal: AbortSignal.timeout(5000),
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: record.email,
          subject: `[thimira.tech] ${record.topic} from ${record.name}`,
          text: `Name: ${record.name}\nEmail: ${record.email}\nTopic: ${record.topic}\nEdge: ${record.location}\nInbox ID: #${record.id}\n\n${record.message}`,
        }),
      }).then((res) => {
        if (res.ok) delivered.push('resend');
      })
    );
  }

  if (jobs.length) {
    await Promise.allSettled(jobs);
  }
  return delivered;
}

async function handleRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  const corsHeaders = path.startsWith('/api/') ? buildCorsHeaders(request, env) : {};

  if (method === 'OPTIONS' && path.startsWith('/api/')) {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    if (method === 'GET' && path === '/') {
      return Response.redirect(`${url.origin}/docs`, 302);
    }
    if (method === 'GET' && path === '/docs') {
      return new Response(renderDocsHtml(), {
        status: 200,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    if (method === 'GET' && path === '/openapi.json') {
      return jsonResponse(OPENAPI_SPEC, 200, { 'Access-Control-Allow-Origin': '*' });
    }

    if (method === 'GET' && path === '/api/health') {
      const dbStart = Date.now();
      let dbOk = false;
      let coffeeCount = 0;
      try {
        const row = await env.DB.prepare('SELECT value FROM counters WHERE key = ?')
          .bind('desk_coffee')
          .first<{ value: number }>();
        dbOk = true;
        coffeeCount = row?.value ?? 0;
      } catch (error) {
        logError('health_db_failed', error);
      }
      const dbLatencyMs = Date.now() - dbStart;

      const demoUrl = env.DEMO_PROBE_URL || 'https://nearusab.me';
      const cachedProbe = await readCache<DemoProbe>(env.DB, DEMO_PROBE_CACHE_KEY);
      let demo: DemoProbe | null = cachedProbe?.data || null;
      if (!cachedProbe || !cachedProbe.fresh) {
        const freshProbe = await probeDemo(demoUrl);
        demo = freshProbe;
        ctx.waitUntil(
          writeCache(env.DB, DEMO_PROBE_CACHE_KEY, freshProbe, DEMO_PROBE_TTL_MS).catch((err) =>
            logError('probe_cache_write_failed', err)
          )
        );
      }

      const cf = request.cf as { colo?: string; country?: string } | undefined;
      logInfo('health_check', { colo: cf?.colo ?? 'DEV', dbOk, dbLatencyMs });

      return jsonResponse(
        {
          ok: dbOk,
          service: 'thimira-portfolio-api',
          runtime: 'cloudflare-workers',
          edge: { colo: cf?.colo || 'LOCAL', visitorCountry: cf?.country || null },
          database: { engine: 'cloudflare-d1', ok: dbOk, latencyMs: dbLatencyMs },
          desk: { colomboTime: colomboTime(), timezone: 'UTC+5:30', coffeeCount },
          demo,
          docsUrl: 'https://api.thimira.tech/docs',
          checkedAt: new Date().toISOString(),
        },
        200,
        corsHeaders
      );
    }

    if (method === 'GET' && path === '/api/desk/coffee') {
      const row = await env.DB.prepare('SELECT value, updated_at FROM counters WHERE key = ?')
        .bind('desk_coffee')
        .first<{ value: number; updated_at: string }>();
      return jsonResponse(
        { count: row?.value ?? 0, updatedAt: row?.updated_at ?? new Date().toISOString() },
        200,
        corsHeaders
      );
    }

    if (method === 'POST' && path === '/api/desk/coffee') {
      const bucket = await hashClientBucket(request, 'coffee');
      const limit = await checkRateLimit(env.DB, bucket, 10, 600);
      if (!limit.allowed) {
        return jsonResponse(
          { error: 'Too many cups brewed in a short window. Give the kettle a minute!', resetAt: limit.resetAt },
          429,
          corsHeaders
        );
      }

      const now = new Date().toISOString();
      const updated = await env.DB.prepare(
        `INSERT INTO counters (key, value, updated_at) VALUES ('desk_coffee', 1, ?)
         ON CONFLICT(key) DO UPDATE SET value = value + 1, updated_at = excluded.updated_at
         RETURNING value, updated_at`
      )
        .bind(now)
        .first<{ value: number; updated_at: string }>();

      logInfo('coffee_brewed', { count: updated?.value ?? 1 });
      return jsonResponse(
        { count: updated?.value ?? 1, updatedAt: updated?.updated_at ?? now, remaining: limit.remaining },
        200,
        corsHeaders
      );
    }

    if (method === 'GET' && path === '/api/activity') {
      const cached = await readCache<ActivityPayload>(env.DB, ACTIVITY_CACHE_KEY);
      if (cached && cached.fresh) {
        return jsonResponse({ ...cached.data, cache: 'hit' }, 200, corsHeaders);
      }

      try {
        const fresh = await fetchLiveActivity(env);
        ctx.waitUntil(
          writeCache(env.DB, ACTIVITY_CACHE_KEY, fresh, ACTIVITY_TTL_MS).catch((err) =>
            logError('activity_cache_write_failed', err)
          )
        );
        return jsonResponse({ ...fresh, cache: 'miss' }, 200, corsHeaders);
      } catch (error) {
        logError('activity_fetch_failed', error);
        if (cached) {
          return jsonResponse({ ...cached.data, cache: 'stale' }, 200, corsHeaders);
        }
        return jsonResponse({ error: 'Unable to fetch upstream activity right now.' }, 502, corsHeaders);
      }
    }

    if (method === 'GET' && path === '/api/pings') {
      const rows = await env.DB.prepare(
        'SELECT id, city, country, region, colo, lat, lon, created_at FROM visitor_pings ORDER BY id DESC LIMIT 36'
      ).all<{
        id: number;
        city: string;
        country: string;
        region: string | null;
        colo: string | null;
        lat: number | null;
        lon: number | null;
        created_at: string;
      }>();

      const stats = await env.DB.prepare(
        'SELECT COUNT(*) as total, COUNT(DISTINCT country) as countries FROM visitor_pings'
      ).first<{ total: number; countries: number }>();

      const cf = request.cf as { city?: string; country?: string; colo?: string } | undefined;

      return jsonResponse(
        {
          pings: rows.results || [],
          stats: { total: stats?.total ?? 0, countries: stats?.countries ?? 0 },
          viewer: { city: cf?.city || null, country: cf?.country || null, colo: cf?.colo || null },
        },
        200,
        corsHeaders
      );
    }

    if (method === 'POST' && path === '/api/pings') {
      const bucket = await hashClientBucket(request, 'ping');
      const limit = await checkRateLimit(env.DB, bucket, 1, 900);
      if (!limit.allowed) {
        return jsonResponse(
          { error: 'Your city ping was already logged recently. Try again in a few minutes.', resetAt: limit.resetAt },
          429,
          corsHeaders
        );
      }

      const cf = request.cf as
        | { city?: string; country?: string; region?: string; colo?: string; latitude?: string; longitude?: string }
        | undefined;

      const city = (cf?.city || 'Colombo').slice(0, 64);
      const country = (cf?.country || 'LK').slice(0, 8);
      const region = cf?.region ? cf.region.slice(0, 64) : null;
      const colo = cf?.colo ? cf.colo.slice(0, 12) : 'EDGE';
      const rawLat = cf?.latitude ? Number.parseFloat(cf.latitude) : 6.9;
      const rawLon = cf?.longitude ? Number.parseFloat(cf.longitude) : 79.9;
      const lat = Number.isFinite(rawLat) ? Math.round(rawLat * 10) / 10 : null;
      const lon = Number.isFinite(rawLon) ? Math.round(rawLon * 10) / 10 : null;
      const createdAt = new Date().toISOString();

      const inserted = await env.DB.prepare(
        `INSERT INTO visitor_pings (city, country, region, colo, lat, lon, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         RETURNING id, city, country, region, colo, lat, lon, created_at`
      )
        .bind(city, country, region, colo, lat, lon, createdAt)
        .first();

      ctx.waitUntil(
        env.DB.prepare(
          'DELETE FROM visitor_pings WHERE id NOT IN (SELECT id FROM visitor_pings ORDER BY id DESC LIMIT ?)'
        )
          .bind(MAX_STORED_PINGS)
          .run()
          .catch((err) => logError('ping_prune_failed', err))
      );

      const stats = await env.DB.prepare(
        'SELECT COUNT(*) as total, COUNT(DISTINCT country) as countries FROM visitor_pings'
      ).first<{ total: number; countries: number }>();

      logInfo('visitor_ping_recorded', { city, country, colo });
      return jsonResponse(
        {
          recorded: true,
          ping: inserted,
          stats: { total: stats?.total ?? 1, countries: stats?.countries ?? 1 },
        },
        200,
        corsHeaders
      );
    }

    if (method === 'POST' && path === '/api/ask') {
      let body: { question?: unknown };
      try {
        body = (await request.json()) as { question?: unknown };
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body.' }, 400, corsHeaders);
      }

      const question = typeof body.question === 'string' ? body.question.trim() : '';
      if (question.length < 3 || question.length > 280) {
        return jsonResponse(
          { error: 'Please ask a concise question between 3 and 280 characters.' },
          400,
          corsHeaders
        );
      }

      const bucket = await hashClientBucket(request, 'ask');
      const limit = await checkRateLimit(env.DB, bucket, 8, 600);
      if (!limit.allowed) {
        return jsonResponse(
          { error: 'Rate limit reached for AI Q&A. Please wait a few minutes and try again.', resetAt: limit.resetAt },
          429,
          corsHeaders
        );
      }

      const model = (env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast') as keyof AiModels;
      let answer = '';
      let source: 'workers-ai' | 'fallback' = 'workers-ai';

      try {
        const aiResponse = await env.AI.run(model, {
          messages: [
            {
              role: 'system',
              content:
                'You are a concise, strictly factual engineering portfolio assistant for Thimira Niranjaya Keerthiwansha. Answer recruiter questions in 2 to 4 crisp sentences using ONLY the verified facts below. Never invent metrics, employers, years, or technologies not explicitly listed. If asked something outside the profile, politely say it is not listed in Thimira’s portfolio and suggest emailing tnirajaya2001@gmail.com.\n\n' +
                THIMIRA_PROFILE_CONTEXT,
            },
            {
              role: 'user',
              content: question,
            },
          ],
          max_tokens: 220,
          temperature: 0.2,
        });
        answer = extractAiText(aiResponse);
      } catch (error) {
        logError('workers_ai_failed', error, { model });
      }

      if (!answer) {
        source = 'fallback';
        answer = deterministicFallbackAnswer(question);
      }

      const citations = extractCitations(question, answer);
      logInfo('ask_answered', { source, model, citations: citations.length });

      return jsonResponse(
        {
          answer,
          model: source === 'workers-ai' ? model : 'grounded-fallback',
          source,
          citations,
          remaining: limit.remaining,
        },
        200,
        corsHeaders
      );
    }

    if (method === 'POST' && path === '/api/contact') {
      let body: {
        name?: unknown;
        email?: unknown;
        topic?: unknown;
        message?: unknown;
        website?: unknown;
      };
      try {
        body = (await request.json()) as typeof body;
      } catch {
        return jsonResponse({ error: 'Invalid JSON request body.' }, 400, corsHeaders);
      }

      // Honeypot field: silently acknowledge bots without storing or alerting.
      if (typeof body.website === 'string' && body.website.trim().length > 0) {
        return jsonResponse(
          { ok: true, id: 0, receivedAt: new Date().toISOString() },
          200,
          corsHeaders
        );
      }

      const name = typeof body.name === 'string' ? body.name.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      const rawTopic = typeof body.topic === 'string' ? body.topic.trim() : '';
      const topic = ALLOWED_TOPICS.has(rawTopic) ? rawTopic : 'General';
      const message = typeof body.message === 'string' ? body.message.trim() : '';

      if (name.length < 2 || name.length > 100) {
        return jsonResponse({ error: 'Please enter your name (2–100 characters).' }, 400, corsHeaders);
      }
      if (!EMAIL_REGEX.test(email) || email.length > 160) {
        return jsonResponse({ error: 'Please enter a valid email address.' }, 400, corsHeaders);
      }
      if (message.length < 5 || message.length > 2000) {
        return jsonResponse({ error: 'Please enter a message (5–2000 characters).' }, 400, corsHeaders);
      }

      const bucket = await hashClientBucket(request, 'contact');
      const limit = await checkRateLimit(env.DB, bucket, 3, 900);
      if (!limit.allowed) {
        return jsonResponse(
          {
            error: 'Too many messages sent recently. Please wait a few minutes or email tnirajaya2001@gmail.com directly.',
            resetAt: limit.resetAt,
          },
          429,
          corsHeaders
        );
      }

      const cf = request.cf as { city?: string; country?: string; colo?: string } | undefined;
      const city = cf?.city ? cf.city.slice(0, 64) : null;
      const country = cf?.country ? cf.country.slice(0, 8) : null;
      const createdAt = new Date().toISOString();

      const inserted = await env.DB.prepare(
        `INSERT INTO contact_messages (name, email, topic, message, country, city, delivered_via, created_at)
         VALUES (?, ?, ?, ?, ?, ?, 'd1', ?)
         RETURNING id, created_at`
      )
        .bind(name, email, topic, message, country, city, createdAt)
        .first<{ id: number; created_at: string }>();

      const recordId = inserted?.id ?? 0;
      const location = [city, country, cf?.colo].filter(Boolean).join(', ') || 'Direct';

      ctx.waitUntil(
        (async () => {
          try {
            const channels = await notifyContactChannels(env, {
              id: recordId,
              name,
              email,
              topic,
              message,
              location,
            });
            if (channels.length > 1 && recordId > 0) {
              await env.DB.prepare('UPDATE contact_messages SET delivered_via = ? WHERE id = ?')
                .bind(channels.join(','), recordId)
                .run();
            }
            logInfo('contact_received', { id: recordId, topic, channels });
          } catch (notifyErr) {
            logError('contact_notify_failed', notifyErr, { id: recordId });
          }
        })()
      );

      return jsonResponse(
        { ok: true, id: recordId, topic, receivedAt: inserted?.created_at ?? createdAt },
        200,
        corsHeaders
      );
    }

    return jsonResponse(
      { error: 'Endpoint not found. Visit /docs for available endpoints.' },
      404,
      corsHeaders
    );
  } catch (err) {
    logError('unhandled_error', err, { path });
    return jsonResponse({ error: 'Internal edge error.' }, 500, corsHeaders);
  }
}

export const app = { fetch: handleRequest };

export default {
  fetch: handleRequest,
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      (async () => {
        try {
          const fresh = await fetchLiveActivity(env);
          await writeCache(env.DB, ACTIVITY_CACHE_KEY, fresh, ACTIVITY_TTL_MS);
          const now = Math.floor(Date.now() / 1000);
          await env.DB.prepare('DELETE FROM rate_limits WHERE reset_at < ?').bind(now).run();
          logInfo('scheduled_refresh_complete', {
            repos: fresh.github.recentRepos.length,
            articles: fresh.medium.articles.length,
          });
        } catch (error) {
          logError('scheduled_refresh_failed', error);
        }
      })()
    );
  },
} satisfies ExportedHandler<Env>;
