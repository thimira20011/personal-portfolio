import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Coffee, FileText, Moon, Sparkles, Sun, Terminal, X } from 'lucide-react';
import { API_DOCS_URL, askPortfolioAI, fetchActivity, fetchHealth } from '../services/portfolioApi';

function getColomboTime() {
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

const QUICK_COMMANDS = ['whoami', 'projects', 'stack', 'activity', 'ask', 'resume', 'coffee', 'ping', 'contact'];

export default function EngineeringConsole({
  open,
  initialCommand,
  onClearInitialCommand,
  onClose,
  data,
  isDarkMode,
  onToggleTheme,
  coffeeCount,
  onBrewCoffee,
  onCopyEmail,
}) {
  const inputRef = useRef(null);
  const outputRef = useRef(null);
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState(() => [
    {
      id: 'welcome',
      kind: 'system',
      text: 'Thimira Niranjaya — Engineering Console v3.0 (connected to api.thimira.tech). Type "help", "ask <question>", or pick a quick command.',
    },
  ]);

  const jumpTo = useCallback(
    (id) => {
      onClose();
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
      }, 40);
    },
    [onClose]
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
              ['stack', 'Core backend, cloud, database, and AI toolkit'],
              ['activity', 'Fetch live cached GitHub pushes & Medium RSS articles'],
              ['ask <q>', 'Ask Workers AI (LLaMA 3.3 70B) about Thimira’s work'],
              ['resume', 'Open Software Engineering or DevOps PDF résumés'],
              ['coffee', 'Brew a fresh global cup on Cloudflare D1'],
              ['theme', 'Switch between dark and light desk lighting'],
              ['ping', 'Probe live Cloudflare Worker health, D1 latency & NearU'],
              ['contact', 'Copy email address or jump to contact form'],
              ['clear', 'Clear console output'],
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
              'Status: Available for software engineering internships (Backend · Cloud · AI).',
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
              ['Systems', 'Rust, Tauri v2, Win32/WinRT FFI, SQLite WAL'],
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
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [`Fresh cup poured on the desk. Counter synced: ${nextCount} ${nextCount === 1 ? 'cup' : 'cups'} brewed.`],
          },
        ]);
        return;
      }

      if (normalized === 'theme') {
        onToggleTheme?.();
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [`Desk lighting switched to ${isDarkMode ? 'light' : 'dark'} mode.`],
          },
        ]);
        return;
      }

      if (normalized === 'contact' || normalized === 'email') {
        onCopyEmail?.();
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
                  `PING www.thimira.tech — UI OK (${rtt}ms) · Edge API currently offline or propagating.`,
                  `Runtime: React 18 + Vite 8 · Theme: ${isDarkMode ? 'dark' : 'light'} · Desk clock: ${getColomboTime()} UTC+5:30`,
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
                      'Live edge activity feed unavailable right now (DNS may still be propagating).',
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
        inputRef.current?.focus();
        setEntries((prev) => [
          ...prev,
          promptEntry,
          {
            id: `res-${idBase}`,
            kind: 'text',
            lines: [
              'Ask anything grounded in Thimira’s projects, stack, or résumés. Examples:',
              '  ask What did Thimira build on NearU?',
              '  ask Compare his backend and DevOps experience',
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
        setEntries((prev) => [
          ...prev,
          promptEntry,
          { id: pendingId, kind: 'system', text: 'Querying Cloudflare Workers AI (LLaMA 3.3 70B) ...' },
        ]);
        setBusy(true);
        const res = await askPortfolioAI(question);
        setBusy(false);

        if (res.ok && res.data?.answer) {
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
    [coffeeCount, data, isDarkMode, onBrewCoffee, onCopyEmail, onToggleTheme]
  );

  useEffect(() => {
    if (!open) return undefined;
    const prevFocus = document.activeElement;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        prevFocus.focus();
      }
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open && initialCommand) {
      execute(initialCommand);
      onClearInitialCommand?.();
    }
  }, [open, initialCommand, execute, onClearInitialCommand]);

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries, open]);

  if (!open) return null;

  const handleKeyDown = (event) => {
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
  };

  return (
    <div
      className="console-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="engineering-console"
        role="dialog"
        aria-modal="true"
        aria-labelledby="engineering-console-title"
      >
        <div className="console-header">
          <div className="console-title-group">
            <Terminal size={15} aria-hidden="true" />
            <h2 id="engineering-console-title" className="mono-meta">
              thimira@desk — ~/portfolio
            </h2>
          </div>
          <div className="console-header-actions">
            <button
              type="button"
              className="console-mini-btn"
              onClick={() => execute('theme')}
              aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title="Toggle theme"
            >
              {isDarkMode ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="console-mini-btn"
              onClick={() => execute('coffee')}
              aria-label="Brew coffee on desk"
              title="Brew coffee"
            >
              <Coffee size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="console-close-btn"
              onClick={onClose}
              aria-label="Close engineering console"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="console-quick-bar" role="group" aria-label="Quick commands">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              className="console-chip mono-meta"
              disabled={busy}
              onClick={() => execute(cmd)}
            >
              {cmd}
            </button>
          ))}
        </div>

        <div ref={outputRef} className="console-output" role="log" aria-live="polite">
          {entries.map((entry) => {
            if (entry.kind === 'command') {
              return (
                <div key={entry.id} className="console-line console-line-cmd mono-meta">
                  <span className="console-prompt">$</span>
                  <span>{entry.text}</span>
                </div>
              );
            }
            if (entry.kind === 'system') {
              return (
                <p key={entry.id} className="console-line console-line-system mono-meta">
                  {entry.text}
                </p>
              );
            }
            if (entry.kind === 'error') {
              return (
                <p key={entry.id} className="console-line console-line-error mono-meta">
                  {entry.text}
                </p>
              );
            }
            if (entry.kind === 'text') {
              return (
                <div key={entry.id} className="console-block">
                  {entry.lines.map((line) => (
                    <p key={line} className="console-line mono-meta">
                      {line}
                    </p>
                  ))}
                </div>
              );
            }
            if (entry.kind === 'ai') {
              return (
                <div key={entry.id} className="console-block console-ai-reply">
                  <p className="console-heading mono-meta">
                    <Sparkles size={12} aria-hidden="true" /> Workers AI · {entry.model}
                  </p>
                  <p className="console-ai-text">{entry.answer}</p>
                  {entry.citations?.length > 0 && (
                    <div className="console-citations">
                      {entry.citations.map((cite) =>
                        cite.external ? (
                          <a
                            key={cite.target}
                            href={cite.target}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="console-cite-pill mono-meta"
                          >
                            {cite.label}
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </a>
                        ) : (
                          <button
                            key={cite.target}
                            type="button"
                            className="console-cite-pill mono-meta"
                            onClick={() => jumpTo(cite.target.replace(/^#/, ''))}
                          >
                            {cite.label}
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              );
            }
            if (entry.kind === 'list') {
              return (
                <div key={entry.id} className="console-block">
                  <p className="console-heading mono-meta">{entry.heading}</p>
                  <dl className="console-kv mono-meta">
                    {entry.items.map(([key, val]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>{val}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              );
            }
            if (entry.kind === 'projects') {
              return (
                <div key={entry.id} className="console-block">
                  <p className="console-heading mono-meta">Selected engineering work</p>
                  <div className="console-action-list">
                    {entry.projects.map((project) => (
                      <button
                        key={project.id}
                        type="button"
                        className="console-jump-btn"
                        onClick={() => jumpTo(`project-title-${project.id}`)}
                      >
                        <span>
                          <strong>{project.title.split('—')[0].trim()}</strong>
                          <small>{project.category} · {project.period}</small>
                        </span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              );
            }
            if (entry.kind === 'resumes') {
              return (
                <div key={entry.id} className="console-block">
                  <p className="console-heading mono-meta">Available PDF résumés</p>
                  <div className="console-action-list">
                    {entry.resumes.map((resume) => (
                      <a
                        key={resume.url}
                        href={resume.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="console-jump-btn"
                      >
                        <span>
                          <strong><FileText size={13} aria-hidden="true" /> {resume.label} résumé</strong>
                          <small>PDF · 2 pages · {resume.size}</small>
                        </span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                </div>
              );
            }
            if (entry.kind === 'contact') {
              return (
                <div key={entry.id} className="console-block">
                  <p className="console-line mono-meta">
                    Copied {entry.email} to clipboard (or select below).
                  </p>
                  <div className="console-action-list">
                    <button
                      type="button"
                      className="console-jump-btn"
                      onClick={() => jumpTo('contact')}
                    >
                      <span>
                        <strong>Jump to Contact section</strong>
                        <small>{entry.email}</small>
                      </span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            }
            return null;
          })}
        </div>

        <form
          className="console-input-row"
          onSubmit={(event) => {
            event.preventDefault();
            execute(command);
          }}
        >
          <span className="console-prompt mono-meta" aria-hidden="true">
            thimira@desk:~$
          </span>
          <input
            ref={inputRef}
            type="text"
            className="console-input mono-meta"
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={busy}
            placeholder="Type help, activity, ask <question>..."
            aria-label="Engineering console command"
            autoComplete="off"
            spellCheck="false"
          />
          <kbd className="console-esc mono-meta" aria-hidden="true">ESC</kbd>
        </form>
      </div>
    </div>
  );
}
