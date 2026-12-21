export const OPENAPI_SPEC = {
  openapi: '3.1.0',
  info: {
    title: 'Thimira Portfolio Edge API',
    version: '1.0.0',
    description:
      'Production Cloudflare Worker powering live telemetry, shared pixel-desk state, anonymous edge-geolocated visitor pings, cached GitHub/Medium activity, and grounded Workers AI Q&A for www.thimira.tech.',
    contact: {
      name: 'Thimira Niranjaya Keerthiwansha',
      url: 'https://www.thimira.tech/',
      email: 'tnirajaya2001@gmail.com',
    },
  },
  servers: [{ url: 'https://api.thimira.tech', description: 'Production Edge API' }],
  paths: {
    '/api/health': {
      get: {
        summary: 'Edge runtime health, D1 latency, and live NearU probe',
        responses: {
          '200': { description: 'Healthy response with edge PoP, D1 query latency, and demo status' },
        },
      },
    },
    '/api/desk/coffee': {
      get: {
        summary: 'Read global visitor coffee count from Cloudflare D1',
        responses: { '200': { description: 'Current counter value and last updated timestamp' } },
      },
      post: {
        summary: 'Increment global coffee count (rate-limited per hashed IP)',
        responses: {
          '200': { description: 'Updated counter value' },
          '429': { description: 'Rate limit exceeded' },
        },
      },
    },
    '/api/activity': {
      get: {
        summary: 'Cached live GitHub activity & Medium RSS publications (10-min D1 TTL)',
        responses: { '200': { description: 'GitHub stats/latest push and Medium articles' } },
      },
    },
    '/api/pings': {
      get: {
        summary: 'List recent anonymous spatial visitor pings (coarse city/country, zero PII)',
        responses: { '200': { description: 'Recent pings and unique country stats' } },
      },
      post: {
        summary: 'Record an anonymous edge-geolocated visitor ping using request.cf',
        responses: {
          '200': { description: 'Recorded ping and refreshed stats' },
          '429': { description: 'Rate limit exceeded (1 ping per 15 min)' },
        },
      },
    },
    '/api/ask': {
      post: {
        summary: 'Grounded recruiter Q&A powered by Cloudflare Workers AI (LLaMA 3.3 70B)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['question'],
                properties: {
                  question: { type: 'string', minLength: 3, maxLength: 280 },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Grounded answer with cited portfolio section links' },
          '400': { description: 'Invalid question payload' },
          '429': { description: 'Rate limit exceeded' },
        },
      },
    },
    '/api/contact': {
      post: {
        summary: 'First-party recruiter contact intake saved to D1 with optional Discord/Telegram/Resend alerts',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'message'],
                properties: {
                  name: { type: 'string', minLength: 2, maxLength: 100 },
                  email: { type: 'string', format: 'email' },
                  topic: { type: 'string', maxLength: 60 },
                  message: { type: 'string', minLength: 5, maxLength: 2000 },
                  website: { type: 'string', description: 'Anti-spam honeypot (must stay empty)' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Message saved to D1 edge inbox' },
          '400': { description: 'Validation error' },
          '429': { description: 'Rate limit exceeded (3 per 15 min)' },
        },
      },
    },
  },
} as const;

export function renderDocsHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>api.thimira.tech — Portfolio Edge API Docs</title>
  <style>
    :root { --page:#171714; --surface:#20201b; --alt:#2b2a23; --ink:#eee5d5; --muted:#c9beab; --sand:#c3a47d; --line:#444236; --accent:#c4f464; --on-accent:#20251a; --mono:ui-monospace,Consolas,Menlo,monospace; }
    * { box-sizing:border-box; }
    body { margin:0; background:var(--page); color:var(--ink); font-family:system-ui,-apple-system,sans-serif; line-height:1.6; }
    main { max-width:920px; margin:0 auto; padding:48px 24px 80px; }
    a { color:var(--accent); text-decoration:none; }
    a:hover { text-decoration:underline; }
    .eyebrow { font-family:var(--mono); font-size:12px; color:var(--sand); letter-spacing:.06em; text-transform:uppercase; }
    h1 { font-size:clamp(30px,5vw,44px); margin:8px 0 12px; letter-spacing:-.03em; }
    .lead { color:var(--muted); max-width:64ch; margin:0 0 28px; }
    .bar { display:flex; flex-wrap:wrap; gap:12px; margin-bottom:36px; }
    .pill { display:inline-flex; align-items:center; gap:8px; padding:8px 14px; border:1px solid var(--line); border-radius:8px; background:var(--surface); font-family:var(--mono); font-size:12px; color:var(--ink); }
    .card { border:1px solid var(--line); border-radius:12px; background:var(--surface); padding:20px 22px; margin-bottom:16px; }
    .head { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .route { display:flex; align-items:center; gap:10px; font-family:var(--mono); font-size:14px; font-weight:700; }
    .method { padding:3px 8px; border-radius:5px; font-size:11px; background:#303a23; color:var(--accent); }
    .method.post { background:#3a3223; color:var(--sand); }
    .desc { color:var(--muted); font-size:14px; margin:10px 0 0; }
    button { padding:7px 13px; border-radius:7px; border:1px solid var(--line); background:var(--alt); color:var(--ink); font-family:var(--mono); font-size:12px; cursor:pointer; }
    button:hover { border-color:var(--accent); color:var(--accent); }
    pre { margin:14px 0 0; padding:14px; border-radius:8px; background:var(--page); border:1px solid var(--line); overflow:auto; font-family:var(--mono); font-size:12px; color:var(--muted); max-height:260px; display:none; }
    pre.open { display:block; }
  </style>
</head>
<body>
  <main>
    <p class="eyebrow">Cloudflare Workers · TypeScript · D1 · Workers AI</p>
    <h1>api.thimira.tech</h1>
    <p class="lead">Live edge backend powering the interactive pixel workspace, spatial visitor blueprint, GitHub &amp; Medium cache, and grounded recruiter Q&amp;A on <a href="https://www.thimira.tech/">www.thimira.tech</a>.</p>
    <div class="bar">
      <a class="pill" href="/openapi.json">OpenAPI 3.1 JSON ↗</a>
      <a class="pill" href="/api/health">Live Health JSON ↗</a>
      <a class="pill" href="https://www.thimira.tech/">Back to Portfolio ↗</a>
    </div>
    <div class="card">
      <div class="head"><div class="route"><span class="method">GET</span>/api/health</div><button onclick="tryGet('/api/health','out-health')">Try live</button></div>
      <p class="desc">Measures Cloudflare D1 latency, reports edge PoP &amp; Sri Lanka time, and returns cached health of nearusab.me.</p>
      <pre id="out-health"></pre>
    </div>
    <div class="card">
      <div class="head"><div class="route"><span class="method">GET</span><span class="method post">POST</span>/api/desk/coffee</div><button onclick="tryGet('/api/desk/coffee','out-coffee')">Try GET</button></div>
      <p class="desc">Global atomic D1 coffee counter wired to the hero pixel mug, protected by hashed-IP rate limiting.</p>
      <pre id="out-coffee"></pre>
    </div>
    <div class="card">
      <div class="head"><div class="route"><span class="method">GET</span>/api/activity</div><button onclick="tryGet('/api/activity','out-activity')">Try live</button></div>
      <p class="desc">10-minute D1-cached GitHub profile/commits and Medium RSS technical articles.</p>
      <pre id="out-activity"></pre>
    </div>
    <div class="card">
      <div class="head"><div class="route"><span class="method">GET</span><span class="method post">POST</span>/api/pings</div><button onclick="tryGet('/api/pings','out-pings')">Try GET</button></div>
      <p class="desc">Anonymous edge-geolocated visitor pings (city, country, 1-decimal coords — zero PII).</p>
      <pre id="out-pings"></pre>
    </div>
    <div class="card">
      <div class="head"><div class="route"><span class="method post">POST</span>/api/ask</div></div>
      <p class="desc">Grounded recruiter Q&amp;A powered by Cloudflare Workers AI (LLaMA 3.3 70B FP8 Fast). Send JSON <code>{"question":"..."}</code>.</p>
    </div>
    <div class="card">
      <div class="head"><div class="route"><span class="method post">POST</span>/api/contact</div></div>
      <p class="desc">First-party contact endpoint with honeypot + hashed-IP rate limiting, persisted in Cloudflare D1 with optional Discord, Telegram, and Resend alerts.</p>
    </div>
  </main>
  <script>
    async function tryGet(path, id) {
      const el = document.getElementById(id);
      el.classList.add('open');
      el.textContent = 'Fetching ' + path + '...';
      try {
        const t0 = performance.now();
        const r = await fetch(path);
        const data = await r.json();
        const ms = Math.round(performance.now() - t0);
        el.textContent = '// HTTP ' + r.status + ' (' + ms + 'ms)\\n' + JSON.stringify(data, null, 2);
      } catch (e) {
        el.textContent = 'Request failed: ' + e;
      }
    }
  </script>
</body>
</html>`;
}
