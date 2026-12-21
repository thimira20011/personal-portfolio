import { useCallback, useState } from 'react';
import { API_DOCS_URL, askPortfolioAI, fetchActivity, fetchHealth } from '../services/portfolioApi';

export function getColomboTime() {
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

export const MODAL_QUICK_COMMANDS = [
  'whoami',
  'projects',
  'stack',
  'activity',
  'ask',
  'resume',
  'coffee',
  'ping',
  'contact',
];

export const HERO_QUICK_COMMANDS = [
  { label: 'whoami', command: 'whoami' },
  { label: 'projects', command: 'projects' },
  { label: 'stack', command: 'stack' },
  { label: 'ask .NET & AWS', command: 'ask Summarize Thimira’s .NET and AWS architecture experience' },
  { label: 'activity', command: 'activity' },
  { label: 'ping', command: 'ping' },
];

export function useEngineeringConsole({
  data,
  isDarkMode,
  onToggleTheme,
  coffeeCount = 0,
  onBrewCoffee,
  onCopyEmail,
  onHealthUpdate,
  onStatusToast,
  inputRef,
  initialEntries,
}) {
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState(
    () =>
      initialEntries || [
        {
          id: 'welcome',
          kind: 'system',
          text: 'Thimira Niranjaya — Engineering Console v3.1 (connected to api.thimira.tech). Type "help", "ask <question>", or pick a quick command.',
        },
      ]
  );

  const execute = useCallback(
    async (rawInput) => {
      const trimmed = rawInput.trim();
      if (!trimmed) return;
      const normalized = trimmed.toLowerCase();
      const idBase = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setHistory((prev) => [trimmed, ...prev.slice(0, 19)]);
      setHistoryCursor(-1);
      setCommand('');

      if (normalized === 'clear') {
        setEntries([]);
        return;
      }

      const promptEntry = { id: `cmd-${idBase}`, kind: 'command', text: trimmed };

      if (normalized === 'help' || normalized === '?') {
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'list',
            heading: 'Available commands',
            items: [
              ['whoami', 'Background, focus areas, and live Sri Lanka time'],
              ['projects', 'Jump directly to flagship engineering case studies'],
              ['stack', 'Core backend, systems, cloud, database, and AI toolkit'],
              ['activity', 'Fetch live cached GitHub pushes & Medium RSS articles'],
              ['ask <q>', 'Ask Workers AI (LLaMA 3.3 70B) about Thimira’s work'],
              ['resume', 'Open Software Engineering or DevOps PDF résumés'],
              ['coffee', 'Brew a fresh global cup on Cloudflare D1'],
              ['theme', 'Switch between dark and light lighting modes'],
              ['ping', 'Probe live Cloudflare Worker health, D1 latency & NearU'],
              ['contact', 'Copy email address or jump to first-party contact form'],
              ['clear', 'Clear terminal output'],
            ],
          },
        ]);
        return;
      }

      if (normalized === 'whoami') {
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [
              `${data.name} — ${data.title}`,
              'Information Systems undergraduate @ Sabaragamuwa University of Sri Lanka (SUSL).',
              `Location: ${data.contact.location} · Local time: ${getColomboTime()} (UTC+5:30)`,
              'Status: Available for software engineering internships (Backend · Cloud · Systems · AI).',
            ],
          },
        ]);
        return;
      }

      if (normalized === 'projects' || normalized === 'work') {
        const flagshipIds = [1, 10, 8, 4, 9];
        const featured = flagshipIds
          .map((id) => data.projects.find((p) => p.id === id))
          .filter(Boolean);
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: `res-${idBase}`, kind: 'projects', projects: featured },
        ]);
        return;
      }

      if (normalized === 'stack' || normalized === 'skills') {
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'list',
            heading: 'Core engineering stack',
            items: [
              ['Backend', '.NET 10, ASP.NET Core, CQRS/MediatR, SignalR, Go/Gin'],
              ['Systems', 'Rust, Tauri v2, Win32/WinRT FFI, Direct2D, SQLite WAL'],
              ['Cloud/Ops', 'AWS (ECS Fargate, VPC, RDS, ALB, CloudWatch), Cloudflare Workers, Docker'],
              ['Data', 'PostgreSQL, PostGIS (Spatial), Redis (Pub/Sub & Cache), Cloudflare D1'],
              ['AI & UI', 'Jac/Jaseci Multi-Agent Systems, Workers AI, React 18/19, Next.js, TypeScript'],
            ],
          },
        ]);
        return;
      }

      if (normalized.startsWith('resume') || normalized === 'cv') {
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: `res-${idBase}`, kind: 'resumes', resumes: data.resumes },
        ]);
        return;
      }

      if (normalized === 'coffee' || normalized === 'brew') {
        const nextCount = onBrewCoffee ? onBrewCoffee() : coffeeCount + 1;
        onStatusToast?.(`Brewed cup #${nextCount} → D1 synced`);
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [
              `Fresh cup poured. Global Cloudflare D1 counter: ${nextCount} ${nextCount === 1 ? 'cup' : 'cups'} brewed.`,
            ],
          },
        ]);
        return;
      }

      if (normalized === 'theme') {
        onToggleTheme?.();
        const nextMode = isDarkMode ? 'light' : 'dark';
        onStatusToast?.(`Switched lighting to ${nextMode} mode`);
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [`Theme switched to ${nextMode} mode.`],
          },
        ]);
        return;
      }

      if (normalized === 'contact' || normalized === 'email') {
        onCopyEmail?.();
        onStatusToast?.('Email copied to clipboard');
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: `res-${idBase}`, kind: 'contact', email: data.contact.email },
        ]);
        return;
      }

      if (normalized === 'ping' || normalized === 'status') {
        const pendingId = `res-${idBase}`;
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: pendingId, kind: 'system', text: 'Probing https://api.thimira.tech/api/health ...' },
        ]);
        setBusy(true);
        const start = performance.now();
        const res = await fetchHealth();
        const rtt = Math.max(1, Math.round(performance.now() - start));
        setBusy(false);

        if (res.ok && res.data) {
          onHealthUpdate?.(res.data, rtt);
          onStatusToast?.(`200 OK · ${rtt}ms · ${res.data.edge?.colo || 'EDGE'}`);
        }

        const nextEntry =
          res.ok && res.data
            ? {
                id: pendingId,
                kind: 'text',
                lines: [
                  `PING api.thimira.tech — 200 OK (${rtt}ms round-trip · PoP: ${res.data.edge?.colo || 'EDGE'})`,
                  `Cloudflare D1: ${res.data.database?.ok ? 'healthy' : 'degraded'} (${res.data.database?.latencyMs ?? '?'}ms) · Coffee total: ${res.data.desk?.coffeeCount ?? coffeeCount}`,
                  res.data.demo
                    ? `NearU demo (${res.data.demo.url}): ${res.data.demo.ok ? `HTTP ${res.data.demo.status} (${res.data.demo.latencyMs}ms)` : 'unreachable'}`
                    : `Local desk clock: ${getColomboTime()} UTC+5:30`,
                  `OpenAPI Docs: ${API_DOCS_URL}`,
                ],
              }
            : {
                id: pendingId,
                kind: 'text',
                lines: [
                  `PING www.thimira.tech — UI OK (${rtt}ms) · Edge API currently offline or unreachable.`,
                  `Runtime: React 18 + Vite 8 · Theme: ${isDarkMode ? 'dark' : 'light'} · Clock: ${getColomboTime()} UTC+5:30`,
                ],
              };

        setEntries((prev) => prev.map((e) => (e.id === pendingId ? nextEntry : e)));
        return;
      }

      if (normalized === 'activity' || normalized === 'github' || normalized === 'medium') {
        const pendingId = `res-${idBase}`;
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: pendingId, kind: 'system', text: 'Fetching cached GitHub & Medium feed from api.thimira.tech ...' },
        ]);
        setBusy(true);
        const res = await fetchActivity();
        setBusy(false);

        if (res.ok && res.data) {
          const items = [];
          if (res.data.github?.latestPush) {
            items.push([
              'GitHub Push',
              `${res.data.github.latestPush.repo} — "${res.data.github.latestPush.message}"`,
            ]);
          }
          if (res.data.github?.publicRepos != null) {
            items.push([
              'GitHub Stats',
              `${res.data.github.publicRepos} public repos · ${res.data.github.followers ?? 0} followers (cache: ${res.data.cache || 'd1'})`,
            ]);
          }
          (res.data.medium?.articles || []).slice(0, 3).forEach((art, idx) => {
            items.push([`Medium #${idx + 1}`, art.title]);
          });
          setEntries((prev) =>
            prev.map((e) =>
              e.id === pendingId
                ? { id: pendingId, kind: 'list', heading: 'Live cached engineering activity', items }
                : e
            )
          );
        } else {
          setEntries((prev) =>
            prev.map((e) =>
              e.id === pendingId
                ? {
                    id: pendingId,
                    kind: 'text',
                    lines: [
                      'Live edge activity feed unavailable right now.',
                      `GitHub: ${data.socialLinks.github} · Medium: ${data.socialLinks.medium}`,
                    ],
                  }
                : e
            )
          );
        }
        return;
      }

      if (normalized === 'ask') {
        setCommand('ask ');
        inputRef?.current?.focus();
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [
              'Ask anything grounded in Thimira’s projects, stack, or résumés. Examples:',
              '  ask What did Thimira build on NearU?',
              '  ask Tell me about Windows Dynamic Island',
            ],
          },
        ]);
        return;
      }

      if (normalized.startsWith('ask ')) {
        const question = trimmed.slice(4).trim();
        if (question.length < 3) {
          setEntries((prev) => [
            ...prev,
            promptEntry,
            { id: `res-${idBase}`, kind: 'error', text: 'Please include a question after "ask".' },
          ]);
          return;
        }
        const pendingId = `res-${idBase}`;
        onStatusToast?.('Querying Workers AI · LLaMA 3.3');
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: pendingId, kind: 'system', text: 'Querying Cloudflare Workers AI (LLaMA 3.3 70B) ...' },
        ]);
        setBusy(true);
        const res = await askPortfolioAI(question);
        setBusy(false);

        if (res.ok && res.data?.answer) {
          onStatusToast?.('Workers AI answered with citations');
          setEntries((prev) =>
            prev.map((e) =>
              e.id === pendingId
                ? {
                    id: pendingId,
                    kind: 'ai',
                    answer: res.data.answer,
                    model: res.data.model,
                    citations: res.data.citations || [],
                  }
                : e
            )
          );
        } else {
          setEntries((prev) =>
            prev.map((e) =>
              e.id === pendingId
                ? {
                    id: pendingId,
                    kind: 'error',
                    text:
                      res.data?.error ||
                      'Workers AI endpoint is currently unreachable. Try "projects", "stack", or "resume".',
                  }
                : e
            )
          );
        }
        return;
      }

      setEntries((prev) => [
        ...prev,
        promptEntry,
        {
          id: `res-${idBase}`,
          kind: 'error',
          text: `Command not found: "${trimmed}". Type "help" or "ask <question>".`,
        },
      ]);
    },
    [coffeeCount, data, inputRef, isDarkMode, onBrewCoffee, onCopyEmail, onHealthUpdate, onStatusToast, onToggleTheme]
  );

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'ArrowUp' && history.length) {
        event.preventDefault();
        const next = Math.min(historyCursor + 1, history.length - 1);
        setHistoryCursor(next);
        setCommand(history[next]);
      } else if (event.key === 'ArrowDown' && historyCursor >= 0) {
        event.preventDefault();
        const next = historyCursor - 1;
        setHistoryCursor(next);
        setCommand(next >= 0 ? history[next] : '');
      }
    },
    [history, historyCursor]
  );

  return {
    command,
    setCommand,
    entries,
    setEntries,
    busy,
    execute,
    handleKeyDown,
  };
}
