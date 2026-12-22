// Strictly factual context grounded in Thimira's verified CV PDFs, src/data/portfolio.js, and src/data/projectStories.js.
// Used by POST /api/ask to prevent hallucinated achievements, metrics, or work history.

export const THIMIRA_PROFILE_CONTEXT = `
IDENTITY:
- Name: Thimira Niranjaya Keerthiwansha (Thimira Niranjaya)
- Title: Full-Stack & .NET Engineer
- Education: BSc (Hons) in Information Systems, Faculty of Computing, Sabaragamuwa University of Sri Lanka (Expected Jul 2028; Current GPA: 3.14 / 4.00)
- Location: Sri Lanka (UTC+5:30; Ratnapura / Colombo)
- Availability: Seeking a Software Engineering or DevOps internship (Backend, Cloud Infrastructure, Systems, and AI)
- Résumés: Software Engineering résumé (/cv/Thimira_SE.pdf) and DevOps résumé (/cv/Thimira_DevOps.pdf)
- Links: Website https://www.thimira.tech | GitHub https://github.com/thimira20011 | LinkedIn https://www.linkedin.com/in/thimira-niranjaya-keerthiwansha | Medium https://medium.com/@tnirajaya2001
- Contact email: tnirajaya2001@gmail.com

SELECTED ENGINEERING PROJECTS:
1. NearU — Campus Marketplace & Ride Sharing (Nov 2025 – Aug 2026) & AWS Lightsail Infrastructure (Ongoing):
   - Role: Lead Developer & Scrum Master leading a 4-developer team (application); Individual DevOps & Cloud Engineer (infrastructure).
   - Application Stack: .NET 10, ASP.NET Core, Entity Framework Core, SignalR (WebSockets with stateful mobile reconnects), Redis (Cache-Aside & Pub/Sub), PostgreSQL + PostGIS + NetTopologySuite, JWT (15-min access / 7-day refresh) & RBAC, xUnit, k6 load testing (50 virtual users), BenchmarkDotNet.
   - Container Optimization: Reduced backend Docker image size by 49% (213 MB to 108 MB) using non-root, shell-less Ubuntu Chiseled containers.
   - Infrastructure Stack: Operates 11 Docker containers on an AWS Lightsail Ubuntu VPS (API, databases, Redis cache, Nginx TLS 1.2/1.3 with 30 req/s per-IP rate limiting + burst 20, Prometheus, Grafana, cAdvisor, Node Exporter, Uptime Kuma), Amazon S3 for website photos, frontend on Vercel, and automated GitHub Actions CI/CD build/test gates.
   - Live demo: https://nearusab.me | Repo: https://github.com/Nearu-Project-SUSL

2. Windows Dynamic Island — Native Rust Desktop Hub for Windows 10 & 11 (Dec 2026 – Present, Open Source v1.4.0):
   - Role: Creator & Systems Engineer.
   - Stack: Rust (2024 Edition, #![deny(unsafe_code)] island-core crate), Tauri v2, Win32/WinRT FFI (windows-rs), DirectComposition borderless shell, React 19, TypeScript, Tailwind v4, SQLite WAL, WASAPI, SMTC, OLE drag-and-drop, Windows OCR, Media Foundation H.264.
   - Key engineering: ~8.2 MB native binary (no Electron), 3-state WS_EX_NOACTIVATE/WS_EX_TRANSPARENT zero-focus-theft state machine, 4-mode Browser Tab Bar Protection (Smart Dodge, SHAppBarMessage Reserve, Auto-Tuck), 60–240 Hz zero-rerender SVG spring physics, 5 selectable shapes, OLED burn-in care, per-app WASAPI mixer, DPAPI-encrypted BYOK AI chat, Claude Code/Codex loopback webhook (127.0.0.1:47821/agent), and SHA-256 verified auto-updater.
   - Download site: https://thimira20011.github.io/windows-dynamic-island/ | Repo: https://github.com/thimira20011/windows-dynamic-island

3. GridWalk AI — Multi-Agent Microgrid Recovery System (Oct 2026):
   - Role: AI Logic & Agent Coordination Developer in 3-member Team IGNITE.
   - Outcome: 1st Runner-Up at AI Hackathon 2026 (Oct 17, 2026), organized by EESoc, University of Moratuwa & powered by Jaseci Labs.
   - Stack: Jac / Jaseci (nodes, edges, walkers), Multi-Agent Systems, LLM APIs, Graph-Based Modeling.
   - Architecture decision: Pairs LLM-assisted recovery proposals with deterministic constraint validation.
   - Repo: https://github.com/Dileesha001/GridWalk-AI | Demo: https://youtu.be/gPm9pV6GcR4

4. GreenOps Intelligence Hub — Cloud Carbon & Efficiency Monitoring (Jan 2026 – Present):
   - Role: Systems & Cloud Engineer (Individual project).
   - Stack: .NET 10, C#, Azure SDK, Roslyn static AST analysis, EF Core, LLaMA 3.3 70B recommendations, Docker Compose, Grafana, Prometheus, OpenTelemetry, Serilog.
   - Collects Azure VM/App Service CPU and memory telemetry every 60 seconds and computes Software Carbon Intensity (SCI) with a 12-region carbon-intensity lookup table and A+ to D efficiency ratings.
   - Repo: https://github.com/thimira20011/GreenOps-Intelligence-Hub

5. AyurFlow — Ayurvedic Clinic Management System (Oct 2026 – Present, In Development):
   - Role: Member A — Backend, Security & DevOps Engineer in a team project.
   - Stack: Go / Gin, pgx, PostgreSQL, Next.js, TypeScript, Argon2id, Docker, GitHub Actions.
   - Built shared Go API, Argon2id credentials, opaque server sessions, login throttling, CSRF checks, role & record authorization, transactional audit writes (rolling back mutations if auditing fails), CI + PostgreSQL integration checks, and encrypted backup/recovery tooling. Complete clinic workflow & pilot acceptance remain in progress.
   - Repo: https://github.com/thimira20011/AyurFlow

OTHER PROJECTS:
- ShadowSense Aurora — AI Scam Detection (May – Jul 2026, Team project): Python, FastAPI, CrewAI (4-agent pipeline combining linguistic, identity, and payload signals into a 0–100 Trust Score), ChromaDB vector search (all-MiniLM-L6-v2 embeddings across 75+ known scam patterns), and React/TypeScript Chrome extension showing a live Trust Gauge in freelance chat interfaces. 1st Runner-Up at Aurora 2026 AI Ideathon (University Level, CSA University of Sri Jayewardenepura, Jul 4, 2026). Repo: https://github.com/thimira20011/ShadowSense-2026-Aurora
- Self-Hosted AI Agents — OpenClaw & Hermes (Apr 2026 – Present, Individual project): AWS Ubuntu 4 GB VPS, Docker Compose, Telegram/GitHub APIs, SQLite session history, fine-grained read-only GitHub token, persistent agent memory, and model-provider fallback routing.
- Reuse Hub v2 (Aug – Sep 2025): React, Node.js, Firebase, Tailwind CSS campus resource-sharing app.
- Knight Fury (Jun 2026): Godot 4, GDScript 2D action-platformer. 2nd Runner-Up at Pixel Pioneers Game Jam v1.0 (SUSL IEEE CS).
- Personal Expense Tracker (2024): Modular OOP Java CLI tracker.

LEADERSHIP, WRITING & CREDENTIALS:
- Associate Technical Lead, AWS Student Builder Group, SUSL (Oct 2026 – Present): Coordinates technical delivery for workshops and events, including troubleshooting and hands-on lab design.
- Graphic Designer & Volunteer, Rotaract Club of SUSL (May 2025 – Present): Creates graphics for SDG campaigns, event flyers, and podcasts; volunteers on environmental projects.
- Technical Writer on Medium (Nov 2025 – Present): 7 technical articles on PostGIS spatial indexing, SignalR ride-sharing backends, Ubuntu Chiseled .NET 10 containers, Cloud VPS AI gateways, and green computing.
- Key Certifications: GitHub Copilot (Microsoft/GitHub, Nov 23, 2026), IBM Continuous Integration & Continuous Delivery (Coursera, Sep 2026), Scrum Fundamentals Certified SFC (SCRUMstudy, Oct 2025), Six Sigma Yellow Belt SSYB (Apr 2026), KodeKloud DevOps Pre-Requisite Course & Docker Training Course for the Absolute Beginner (Feb 2025), Anthropic AI Fluency for Students (Apr 2026), Educative MCP Fundamentals for Building AI Agents (Apr 2026).
`.trim();

export interface Citation {
  label: string;
  target: string;
  external?: boolean;
}

const DOTNET_OR_CSHARP_RE = /(?:^|[^\w])(?:\.net|c#)(?=$|[^\w])/i;

export function matchesDotNetOrCSharp(text: string): boolean {
  return DOTNET_OR_CSHARP_RE.test(text);
}

export function extractCitations(question: string, answer: string): Citation[] {
  const haystack = `${question} ${answer}`.toLowerCase();
  const cites: Citation[] = [];
  const push = (label: string, target: string, external = false) => {
    if (!cites.some((c) => c.target === target)) {
      cites.push({ label, target, external });
    }
  };

  if (
    matchesDotNetOrCSharp(haystack) ||
    /\b(nearu|dotnet|signalr|postgis|redis|chiseled|k6|benchmarkdotnet|ride)\b/.test(haystack)
  ) {
    push('NearU Case Study', '#project-title-1');
  }
  if (/\b(dynamic island|windows-dynamic-island|rust|tauri|win32|winrt|directcomposition|wasapi|smtc|desktop hub|oled)\b/.test(haystack)) {
    push('Windows Dynamic Island', '#project-title-10');
  }
  if (/\b(gridwalk|jac|jaseci|microgrid|hackathon|multi-agent|agentic|ignite)\b/.test(haystack)) {
    push('GridWalk AI Case Study', '#project-title-8');
  }
  if (/\b(greenops|carbon|sci|roslyn|azure|grafana|prometheus|opentelemetry|observability)\b/.test(haystack)) {
    push('GreenOps Case Study', '#project-title-4');
  }
  if (/\b(ayurflow|go|golang|gin|pgx|argon2|audit|csrf|security|clinic)\b/.test(haystack)) {
    push('AyurFlow Case Study', '#project-title-9');
  }
  if (/\b(aws|lightsail|nginx|s3|docker|devops|cloud|ci\/cd|k6|openclaw|hermes|prometheus|grafana)\b/.test(haystack)) {
    push('DevOps Résumé (PDF)', '/cv/Thimira_DevOps.pdf', true);
  }
  if (/\b(resume|cv|intern|hire|role|software engineer|se|experience|gpa|susl|university)\b/.test(haystack)) {
    push('SE Résumé (PDF)', '/cv/Thimira_SE.pdf', true);
  }
  if (/\b(aws student|lead|club|timeline|education|degree|rotaract)\b/.test(haystack)) {
    push('Experience & Education', '#experience');
  }
  if (/\b(cert|copilot|scrum|kodekloud|mcp|credential)\b/.test(haystack)) {
    push('Credentials', '#certifications');
  }
  if (/\b(contact|email|reach|talk|interview)\b/.test(haystack)) {
    push('Contact Thimira', '#contact');
  }

  return cites.slice(0, 4);
}
