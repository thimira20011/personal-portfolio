import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Coffee, FileText, Moon, Sun, Terminal, X } from 'lucide-react';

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

const QUICK_COMMANDS = ['whoami', 'projects', 'stack', 'resume', 'coffee', 'ping', 'contact'];

export default function EngineeringConsole({
  open,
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
  const [entries, setEntries] = useState(() => [
    {
      id: 'welcome',
      kind: 'system',
      text: 'Thimira Niranjaya — Engineering Console v2.0. Type "help" or pick a quick command below.',
    },
  ]);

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
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries, open]);

  if (!open) return null;

  const jumpTo = (id) => {
    onClose();
    setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }, 40);
  };

  const execute = (rawInput) => {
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
    let responseEntry;

    if (normalized === 'help' || normalized === '?') {
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'list',
        heading: 'Available commands',
        items: [
          ['whoami', 'Background, focus areas, and live Sri Lanka time'],
          ['projects', 'Jump directly to flagship engineering case studies'],
          ['stack', 'Core backend, cloud, database, and AI toolkit'],
          ['resume', 'Open Software Engineering or DevOps PDF résumés'],
          ['coffee', 'Brew a fresh cup on the hero pixel desk'],
          ['theme', 'Switch between dark and light desk lighting'],
          ['ping', 'Check portfolio runtime & local timezone status'],
          ['contact', 'Copy email address or jump to contact form'],
          ['clear', 'Clear console output'],
        ],
      };
    } else if (normalized === 'whoami') {
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'text',
        lines: [
          `${data.name} — ${data.title}`,
          'Information Systems undergraduate @ Sabaragamuwa University of Sri Lanka (SUSL).',
          `Location: ${data.contact.location} · Local time: ${getColomboTime()} (UTC+5:30)`,
          'Status: Available for software engineering internships (Backend · Cloud · AI).',
        ],
      };
    } else if (normalized === 'projects' || normalized === 'work') {
      const flagshipIds = [1, 8, 4, 9];
      const featured = flagshipIds
        .map((id) => data.projects.find((p) => p.id === id))
        .filter(Boolean);
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'projects',
        projects: featured,
      };
    } else if (normalized === 'stack' || normalized === 'skills') {
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'list',
        heading: 'Core engineering stack',
        items: [
          ['Backend', '.NET 10, ASP.NET Core, CQRS/MediatR, SignalR, Go/Gin'],
          ['Cloud/Ops', 'AWS (ECS Fargate, VPC, RDS, ALB, CloudWatch), Docker, CI/CD'],
          ['Data', 'PostgreSQL, PostGIS (Spatial), Redis (Pub/Sub & Cache), EF Core'],
          ['AI & UI', 'Jac/Jaseci Multi-Agent Systems, React 18, Next.js, TypeScript'],
        ],
      };
    } else if (normalized.startsWith('resume') || normalized === 'cv') {
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'resumes',
        resumes: data.resumes,
      };
    } else if (normalized === 'coffee' || normalized === 'brew') {
      const nextCount = onBrewCoffee ? onBrewCoffee() : coffeeCount + 1;
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'text',
        lines: [`Fresh cup poured on the desk. Session counter: ${nextCount} ${nextCount === 1 ? 'cup' : 'cups'} brewed.`],
      };
    } else if (normalized === 'theme') {
      onToggleTheme?.();
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'text',
        lines: [`Desk lighting switched to ${isDarkMode ? 'light' : 'dark'} mode.`],
      };
    } else if (normalized === 'ping' || normalized === 'status') {
      const start = performance.now();
      const elapsed = Math.max(1, Math.round((performance.now() - start + 0.4) * 10) / 10);
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'text',
        lines: [
          `PING www.thimira.tech — 200 OK (${elapsed}ms UI tick)`,
          `Runtime: React 18 + Vite 8 · Theme: ${isDarkMode ? 'dark' : 'light'} · Local desk clock: ${getColomboTime()} UTC+5:30`,
          'Note: Ready for Phase 3 live /api/health & Redis telemetry integration.',
        ],
      };
    } else if (normalized === 'contact' || normalized === 'email') {
      onCopyEmail?.();
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'contact',
        email: data.contact.email,
      };
    } else {
      responseEntry = {
        id: `res-${idBase}`,
        kind: 'error',
        text: `Command not found: "${trimmed}". Type "help" or click one of the quick commands above.`,
      };
    }

    setEntries((prev) => [...prev, promptEntry, responseEntry]);
  };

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
            placeholder="Type help, projects, stack, coffee..."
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
