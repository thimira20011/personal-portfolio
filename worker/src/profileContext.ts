// Strictly factual context grounded in src/data/portfolio.js & src/data/projectStories.js.
// Used by POST /api/ask to prevent hallucinated achievements, metrics, or work history.

export const THIMIRA_PROFILE_CONTEXT = `
IDENTITY:
- Name: Thimira Niranjaya Keerthiwansha (Thimira Niranjaya)
- Title: Full-Stack & .NET Engineer
- Education: BSc (Hons) in Information Systems, Faculty of Computing, Sabaragamuwa University of Sri Lanka (July 2024 – July 2028 expected; Current GPA: 3.14 / 4.00)
- Location: Ratnapura, Sri Lanka (UTC+5:30)
- Availability: Seeking a software engineering internship (focus on backend engineering, distributed systems, cloud infrastructure, and AI)
- Résumés: Software Engineering résumé (/cv/Thimira_SE.pdf) and DevOps résumé (/cv/Thimira_DevOps.pdf)
- Links: Website https://www.thimira.tech | GitHub https://github.com/thimira20011 | LinkedIn https://www.linkedin.com/in/thimira-niranjaya-keerthiwansha | Medium https://medium.com/@tnirajaya2001
- Contact email: tnirajaya2001@gmail.com

SELECTED ENGINEERING PROJECTS:
1. NearU — Microservices Ride-Sharing Platform (Oct 2024 – Present):
   - Role: Lead Backend & Cloud Engineer / Scrum Master leading a 4-developer team.
   - Stack: .NET 10, ASP.NET Core, MediatR CQRS, Clean Architecture, Repository Pattern, EF Core, SignalR (WebSockets), Redis (Cache-Aside & Pub/Sub), PostgreSQL + PostGIS spatial indexing, RabbitMQ, JWT/RBAC/BCrypt, Docker (11 services), AWS ECS Fargate, Multi-AZ VPC (ap-south-1), ALB, RDS PostgreSQL Multi-AZ, CloudWatch, Route 53.
   - Live demo: https://nearusab.me | Repo: https://github.com/Nearu-Project-SUSL
   - Architecture decision: Spatial queries belong in PostGIS while short-lived updates and fan-out use Redis and SignalR.

2. Windows Dynamic Island — Native Rust Desktop Hub for Windows 10 & 11 (Dec 2026 – Present, Open Source v1.4.0):
   - Role: Creator & Systems Engineer.
   - Stack: Rust (2024 Edition, #![deny(unsafe_code)] island-core crate), Tauri v2, Win32/WinRT FFI (windows-rs), React 19, TypeScript, Tailwind v4, SQLite WAL, WASAPI, SMTC, OLE drag-and-drop, Windows OCR, Media Foundation H.264.
   - Key engineering: ~8.2 MB native binary (no Electron), 3-state WS_EX_NOACTIVATE/WS_EX_TRANSPARENT zero-focus-theft state machine, 4-mode Browser Tab Bar Protection (Smart Dodge, SHAppBarMessage Reserve, Auto-Tuck), 60–240 Hz zero-rerender SVG spring physics, 5 selectable shapes, OLED burn-in care, per-app WASAPI mixer, DPAPI-encrypted BYOK AI chat, Claude Code/Codex loopback webhook (127.0.0.1:47821/agent), and SHA-256 verified auto-updater.
   - Download site: https://thimira20011.github.io/windows-dynamic-island/ | Repo: https://github.com/thimira20011/windows-dynamic-island

3. GridWalk AI — Multi-Agent Microgrid Recovery System (Oct 2026):
   - Role: AI Agent Coordination Developer in 3-member Team IGNITE.
   - Outcome: 1st Runner-Up at AI Hackathon 2026 (Oct 17, 2026), organized by EESoc, University of Moratuwa & powered by Jaseci Labs.
   - Stack: Jac / Jaseci (nodes, edges, walkers), Multi-Agent Systems, LLM APIs, Graph-Based Modeling.
   - Architecture decision: Pairs LLM-assisted recovery proposals with deterministic constraint validation.

3. GreenOps Intelligence Hub — Cloud Carbon & Efficiency Engine (Jan 2026 – Present):
   - Role: Systems & Cloud Engineer.
   - Stack: .NET 10, C#, Azure SDK, Roslyn static AST analysis, EF Core, LLaMA 3.3 70B recommendations, Docker Compose, Grafana, Prometheus, OpenTelemetry.
   - Implements the Green Software Foundation Software Carbon Intensity (SCI) formula ((E * I + M) / R) with a 12-region carbon lookup table.

4. AyurFlow — Ayurvedic Clinic Management System (Oct 2026 – Present, In Development):
   - Role: Member A — Backend, Security & DevOps Engineer in a team project.
   - Stack: Go / Gin, pgx, PostgreSQL, Next.js, TypeScript, Argon2id, Docker, GitHub Actions.
   - Built shared Go API, Argon2id credentials, opaque server sessions, login throttling, CSRF checks, role & record authorization, transactional audit writes (rolling back mutations if auditing fails), CI + PostgreSQL integration checks, and encrypted backup/recovery tooling. Complete clinic workflow & pilot acceptance are still in progress.

OTHER PROJECTS:
- ShadowSense (Jan–Feb 2026): Python, FastAPI, Isolation Forests ML fraud detection. 1st Runner-Up at Aurora 2026 (University Level, CSA University of Sri Jayewardenepura).
- Reuse Hub v2 (Aug–Sep 2025): React, Node.js, Firebase, Tailwind CSS campus resource-sharing app.
- Knight Fury (Jun–Jul 2026): Godot 4, GDScript 2D platformer. 2nd Runner-Up at Pixel Pioneers Game Jam v1.0 (SUSL IEEE CS).
- Personal Expense Tracker (2024): Modular OOP Java CLI tracker.

LEADERSHIP, WRITING & CREDENTIALS:
- Associate Technical Lead, AWS Student Builder Group, SUSL (Oct 2026 – Present): Coordinates workshops, troubleshooting, and hands-on labs.
- Technical Writer on Medium (Nov 2025 – Present): 7 technical articles on PostGIS spatial indexing, SignalR ride-sharing backends, Ubuntu Chiseled .NET 10 containers, Cloud VPS AI gateways, and green computing.
- Rotaract Club of SUSL (Media Contributor) & IEEE Student Branch / Computer Society member.
- Key Certifications: GitHub Copilot (Microsoft/GitHub, Nov 2026), IBM CI/CD (Coursera, Sep 2026), KodeKloud Complete DevOps Bootcamp & Docker, Scrum Fundamentals (SFC), Six Sigma Yellow Belt, Anthropic AI Fluency, Educative MCP Fundamentals.
`.trim();

export interface Citation {
  label: string;
  target: string;
  external?: boolean;
}

export function extractCitations(question: string, answer: string): Citation[] {
  const haystack = `${question} ${answer}`.toLowerCase();
  const cites: Citation[] = [];
  const push = (label: string, target: string, external = false) => {
    if (!cites.some((c) => c.target === target)) {
      cites.push({ label, target, external });
    }
  };

  if (/\b(nearu|\.net|dotnet|c#|signalr|postgis|redis|rabbitmq|cqrs|mediatr|ride)\b/.test(haystack)) {
    push('NearU Case Study', '#project-title-1');
  }
  if (/\b(dynamic island|windows-dynamic-island|rust|tauri|win32|winrt|wasapi|smtc|desktop hub|oled)\b/.test(haystack)) {
    push('Windows Dynamic Island', '#project-title-10');
  }
  if (/\b(gridwalk|jac|jaseci|microgrid|hackathon|multi-agent|agentic|ignite)\b/.test(haystack)) {
    push('GridWalk AI Case Study', '#project-title-8');
  }
  if (/\b(greenops|carbon|sci|roslyn|azure|grafana|prometheus|opentelemetry|observability)\b/.test(haystack)) {
    push('GreenOps Case Study', '#project-title-4');
  }
  if (/\b(ayurflow|go\b|golang|gin|pgx|argon2|audit|csrf|security|clinic)\b/.test(haystack)) {
    push('AyurFlow Case Study', '#project-title-9');
  }
  if (/\b(aws|ecs|vpc|rds|docker|devops|cloud|ci\/cd|kubernetes|terraform)\b/.test(haystack)) {
    push('DevOps Résumé (PDF)', '/cv/Thimira_DevOps.pdf', true);
  }
  if (/\b(resume|cv|intern|hire|role|software engineer|se\b|experience|gpa|susl|university)\b/.test(haystack)) {
    push('SE Résumé (PDF)', '/cv/Thimira_SE.pdf', true);
  }
  if (/\b(aws student|lead|club|timeline|education|degree)\b/.test(haystack)) {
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
