import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, useMotionTemplate, useSpring, useTransform } from 'motion/react';
import {
  Activity,
  ArrowUpRight,
  ChevronRight,
  Coffee,
  Command,
  Cpu,
  Database,
  GitBranch,
  GitCommit,
  Globe,
  Moon,
  Newspaper,
  Radio,
  Sparkles,
  Sun,
  Terminal,
  Zap,
} from 'lucide-react';
import { API_DOCS_URL, fetchHealth } from '../services/portfolioApi';
import { getColomboTime, HERO_QUICK_COMMANDS, useEngineeringConsole } from '../hooks/useEngineeringConsole';
import ConsoleOutput from './ConsoleOutput';

const WORKBENCH_TABS = [
  { id: 'terminal', label: 'Terminal', icon: Terminal },
  { id: 'trace', label: 'Edge Trace', icon: Activity },
  { id: 'pulse', label: 'Live Pulse', icon: Radio },
];

function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(d);
}

export default function HeroWorkbench({
  data,
  paused = false,
  isDarkMode = true,
  onToggleTheme,
  onOpenConsole,
  coffeeCount = 0,
  onBrewCoffee,
  onCopyEmail,
  health = null,
  activity = null,
  onHealthUpdate,
}) {
  const sceneRef = useRef(null);
  const inputRef = useRef(null);
  const outputRef = useRef(null);
  const toastTimer = useRef(null);
  const probeTimer = useRef(null);

  const [activeTab, setActiveTab] = useState('terminal');
  const [selectedNode, setSelectedNode] = useState('edge');
  const [probing, setProbing] = useState(false);
  const [probeHistory, setProbeHistory] = useState([]);
  const [lastProbeRtt, setLastProbeRtt] = useState(null);
  const [islandToast, setIslandToast] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [clock, setClock] = useState(getColomboTime);

  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(!document.hidden);

  const running = !paused && !reduced && inView && visible;

  const pointerX = useSpring(0, { mass: 1, stiffness: 120, damping: 22 });
  const pointerY = useSpring(0, { mass: 1, stiffness: 120, damping: 22 });
  const rotateX = useTransform(pointerY, (v) => v * -4.5);
  const rotateY = useTransform(pointerX, (v) => v * 6);
  const transform = useMotionTemplate`perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

  const showToast = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setIslandToast(message);
    toastTimer.current = setTimeout(() => setIslandToast(''), 2800);
  }, []);

  const initialEntries = useMemo(
    () => [{ id: 'hero-boot', kind: 'boot' }],
    []
  );

  const { command, setCommand, entries, busy, execute, handleKeyDown } = useEngineeringConsole({
    data,
    isDarkMode,
    onToggleTheme,
    coffeeCount,
    onBrewCoffee,
    onCopyEmail,
    onHealthUpdate: (nextHealth, rtt) => {
      onHealthUpdate?.(nextHealth);
      if (typeof rtt === 'number') {
        setLastProbeRtt(rtt);
        setProbeHistory((prev) => [...prev.slice(-5), rtt]);
      }
    },
    onStatusToast: showToast,
    inputRef,
    initialEntries,
  });

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => setReduced(preference.matches);
    const onVisibility = () => setVisible(!document.hidden);
    preference.addEventListener?.('change', onPreference);
    document.addEventListener('visibilitychange', onVisibility);
    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (observer && sceneRef.current) observer.observe(sceneRef.current);
    const tick = setInterval(() => setClock(getColomboTime()), 30000);
    return () => {
      preference.removeEventListener?.('change', onPreference);
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
      clearInterval(tick);
      clearTimeout(toastTimer.current);
      clearTimeout(probeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!running || inputFocused) {
      pointerX.set(0);
      pointerY.set(0);
    }
  }, [running, inputFocused, pointerX, pointerY]);

  useEffect(() => {
    if (outputRef.current && activeTab === 'terminal') {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries, activeTab]);

  const handlePointerMove = (event) => {
    if (
      !running ||
      inputFocused ||
      event.pointerType === 'touch' ||
      !window.matchMedia('(hover: hover) and (pointer: fine)').matches
    ) {
      return;
    }
    const bounds = sceneRef.current.getBoundingClientRect();
    const nx = (event.clientX - bounds.left) / bounds.width;
    const ny = (event.clientY - bounds.top) / bounds.height;
    sceneRef.current.style.setProperty('--mx', `${Math.round(nx * 100)}%`);
    sceneRef.current.style.setProperty('--my', `${Math.round(ny * 100)}%`);
    pointerX.set(Math.max(-0.5, Math.min(0.5, nx - 0.5)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, ny - 0.5)));
  };

  const handlePointerLeave = () => {
    pointerX.set(0);
    pointerY.set(0);
  };

  const jumpTo = useCallback((id) => {
    document.getElementById(id)?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    });
  }, []);

  const handleIslandBrew = () => {
    const next = onBrewCoffee ? onBrewCoffee() : coffeeCount + 1;
    showToast(`Brewed cup #${next} → D1 synced`);
  };

  const handleIslandTheme = () => {
    onToggleTheme?.();
    showToast(isDarkMode ? 'Lighting → daylight mode' : 'Lighting → dark studio mode');
  };

  const handleLiveProbe = async () => {
    if (probing) return;
    setProbing(true);
    setSelectedNode('edge');
    showToast('Probing api.thimira.tech ...');
    const started = performance.now();
    const res = await fetchHealth({ allowInTest: true });
    const rtt = Math.max(1, Math.round(performance.now() - started));

    if (res.ok && res.data) {
      onHealthUpdate?.(res.data);
      setLastProbeRtt(rtt);
      setProbeHistory((prev) => [...prev.slice(-5), rtt]);
      showToast(`200 OK · ${rtt}ms RTT · ${res.data.edge?.colo || 'EDGE'}`);
    } else {
      showToast('Edge probe timed out — retry shortly');
    }

    clearTimeout(probeTimer.current);
    probeTimer.current = setTimeout(() => setProbing(false), 700);
  };

  const switchToAsk = () => {
    setActiveTab('terminal');
    setCommand('ask ');
    setTimeout(() => inputRef.current?.focus(), 30);
  };

  const displayedCoffee = Math.max(coffeeCount, health?.desk?.coffeeCount ?? 0);
  const edgeColo = health?.edge?.colo || 'EDGE';
  const dbLatency = health?.database?.latencyMs;
  const demoStatus = health?.demo?.ok ? `${health.demo.status}` : null;
  const demoLatency = health?.demo?.latencyMs;

  const nodeInspector = {
    client: {
      title: 'Browser Client · www.thimira.tech',
      detail: 'React 18 + Vite 8 frontend over Vercel Edge. Sends zero-tracker CORS requests directly to api.thimira.tech.',
      actionLabel: 'Run ping in Terminal',
      onAction: () => {
        setActiveTab('terminal');
        execute('ping');
      },
    },
    edge: {
      title: `Cloudflare Worker · ${edgeColo} PoP`,
      detail: health?.ok
        ? `Zero-dependency TypeScript router running on Cloudflare Edge (${edgeColo}). Last check healthy with OpenAPI 3.1 docs.`
        : 'Zero-dependency TypeScript Worker serving /api/health, /api/ask, /api/activity, /api/pings, and /api/contact.',
      href: API_DOCS_URL,
      actionLabel: 'Open /docs',
    },
    d1: {
      title: `Cloudflare D1 SQLite${dbLatency != null ? ` · ${dbLatency}ms` : ''}`,
      detail: `Edge SQLite backing global desk coffee (${displayedCoffee} brewed), anonymous city pings, D1 TTL cache, rate limits, and contact inbox.`,
      actionLabel: 'Brew cup in D1',
      onAction: handleIslandBrew,
    },
    ai: {
      title: 'Workers AI · LLaMA 3.3 70B',
      detail: 'Grounded recruiter Q&A constrained strictly to Thimira’s verified projects, résumés, and awards with clickable source citations.',
      actionLabel: 'Ask AI now',
      onAction: switchToAsk,
    },
    origin: {
      title: 'Upstream Sync · GitHub, Medium & NearU',
      detail: `${activity?.github?.publicRepos != null ? `${activity.github.publicRepos} GitHub repos · ` : ''}${activity?.medium?.articles?.length || 0} Medium RSS notes cached in D1 (10m TTL + 6h Cron)${demoStatus ? ` · NearU HTTP ${demoStatus}` : ''}.`,
      actionLabel: 'Open Live Pulse',
      onAction: () => setActiveTab('pulse'),
    },
  }[selectedNode];

  const maxSpark = Math.max(80, ...probeHistory, 1);

  return (
    <div
      ref={sceneRef}
      className="hero-workbench"
      data-running={running}
      data-probing={probing}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div className="workbench-tilt" style={{ transform }}>
        {/* Dynamic Island-style Live Telemetry Pill */}
        <div
          className="workbench-island"
          data-expanded={Boolean(islandToast || probing)}
          role="region"
          aria-label="Live edge status island"
        >
          <div className="island-primary-row">
            <span className="island-beacon-group mono-meta">
              <span className="island-dot" aria-hidden="true" />
              <span>
                {probing
                  ? 'PROBING…'
                  : health?.ok
                    ? `${edgeColo} · ${dbLatency != null ? `${dbLatency}ms` : '200 OK'}`
                    : 'API.THIMIRA.TECH'}
              </span>
            </span>

            <span className="island-divider" aria-hidden="true" />

            {clock && (
              <span className="island-clock mono-meta" title="Sri Lanka Standard Time (UTC+5:30)">
                LK {clock}
              </span>
            )}

            <div className="island-controls">
              {onBrewCoffee && (
                <button
                  type="button"
                  className="island-btn island-brew-btn mono-meta"
                  onClick={handleIslandBrew}
                  aria-label={`Brew desk coffee (${displayedCoffee} brewed)`}
                  title="Brew a cup on Cloudflare D1"
                >
                  <Coffee size={12} aria-hidden="true" />
                  <span>{displayedCoffee}</span>
                </button>
              )}
              {onToggleTheme && (
                <button
                  type="button"
                  className="island-btn island-theme-btn"
                  onClick={handleIslandTheme}
                  aria-label={isDarkMode ? 'Switch workbench to light mode' : 'Switch workbench to dark mode'}
                  aria-pressed={!isDarkMode}
                  title="Toggle theme lighting"
                >
                  {isDarkMode ? <Sun size={12} aria-hidden="true" /> : <Moon size={12} aria-hidden="true" />}
                </button>
              )}
              {onOpenConsole && (
                <button
                  type="button"
                  className="island-btn island-expand-btn mono-meta"
                  onClick={onOpenConsole}
                  aria-label="Expand full engineering console"
                  title="Open full modal console (Ctrl+K / Cmd+K)"
                >
                  <Command size={10} aria-hidden="true" />
                  <span>K</span>
                </button>
              )}
            </div>
          </div>

          <div className="island-toast-row mono-meta" role="status" aria-live="polite">
            {islandToast && (
              <>
                <Zap size={11} aria-hidden="true" />
                <span>{islandToast}</span>
              </>
            )}
          </div>
        </div>

        {/* Main Workbench Chassis */}
        <div className="workbench-frame">
          <div className="workbench-header">
            <div className="workbench-ident mono-meta">
              <span className="workbench-lights" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="workbench-host">thimira@edge:~/portfolio</span>
            </div>

            <div className="workbench-tabs" role="tablist" aria-label="Workbench views">
              {WORKBENCH_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`wb-tab-${tab.id}`}
                    aria-selected={active}
                    aria-controls={`wb-panel-${tab.id}`}
                    className="workbench-tab mono-meta"
                    data-active={active}
                    onClick={() => setActiveTab(tab.id)}
                  >
                    {active && (
                      <motion.span
                        className="workbench-tab-pill"
                        layoutId="workbench-tab-active"
                        transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 32 }}
                        aria-hidden="true"
                      />
                    )}
                    <Icon size={12} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="workbench-body">
            {/* TAB 1: LIVE EMBEDDED TERMINAL */}
            {activeTab === 'terminal' && (
              <div
                id="wb-panel-terminal"
                role="tabpanel"
                aria-labelledby="wb-tab-terminal"
                className="wb-terminal-panel"
              >
                <div className="wb-quick-bar" role="group" aria-label="Quick terminal commands">
                  {HERO_QUICK_COMMANDS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className="wb-chip mono-meta"
                      disabled={busy}
                      onClick={() => execute(item.command)}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <div ref={outputRef} className="wb-terminal-output" role="log" aria-live="polite">
                  <ConsoleOutput entries={entries} onJump={jumpTo} health={health} />
                </div>

                <form
                  className="wb-input-row"
                  onSubmit={(event) => {
                    event.preventDefault();
                    execute(command);
                  }}
                >
                  <span className="wb-prompt mono-meta" aria-hidden="true">
                    $
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    className="wb-input mono-meta"
                    value={command}
                    onChange={(event) => setCommand(event.target.value)}
                    onKeyDown={handleKeyDown}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    disabled={busy}
                    placeholder="Type projects, ping, or ask <question>..."
                    aria-label="Interactive hero terminal command"
                    autoComplete="off"
                    spellCheck="false"
                  />
                  <button
                    type="submit"
                    className="wb-run-btn mono-meta"
                    disabled={busy || !command.trim()}
                    aria-label="Run terminal command"
                  >
                    <span>Run</span>
                    <ChevronRight size={12} aria-hidden="true" />
                  </button>
                </form>
              </div>
            )}

            {/* TAB 2: LIVE EDGE TRACE TOPOLOGY */}
            {activeTab === 'trace' && (
              <div
                id="wb-panel-trace"
                role="tabpanel"
                aria-labelledby="wb-tab-trace"
                className="wb-trace-panel"
              >
                <div className="wb-trace-stage">
                  <svg
                    viewBox="0 0 520 198"
                    className="wb-trace-svg"
                    fill="none"
                    role="img"
                    aria-label="Live edge request topology from browser through Cloudflare Worker to D1, Workers AI, and upstream feeds"
                  >
                    <defs>
                      <pattern id="wb-dot-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="0.85" className="wb-grid-dot" />
                      </pattern>
                    </defs>
                    <rect width="520" height="198" fill="url(#wb-dot-grid)" />

                    {/* Base traces */}
                    <path d="M 118 99 C 148 99, 152 99, 182 99" className="wb-trace-base" />
                    <path d="M 288 99 C 330 99, 332 38, 374 38" className="wb-trace-base" />
                    <path d="M 288 99 C 330 99, 332 99, 374 99" className="wb-trace-base" />
                    <path d="M 288 99 C 330 99, 332 160, 374 160" className="wb-trace-base" />

                    {/* Animated directional packet streams */}
                    <path d="M 118 99 C 148 99, 152 99, 182 99" className="wb-packet-stream wb-stream-main" />
                    <path d="M 288 99 C 330 99, 332 38, 374 38" className="wb-packet-stream wb-stream-d1" />
                    <path d="M 288 99 C 330 99, 332 99, 374 99" className="wb-packet-stream wb-stream-ai" />
                    <path d="M 288 99 C 330 99, 332 160, 374 160" className="wb-packet-stream wb-stream-origin" />

                    {/* Edge radar halo */}
                    <circle cx="235" cy="99" r="46" className="wb-edge-halo" />

                    {/* Node 1: Client */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="Inspect Browser Client node"
                      aria-pressed={selectedNode === 'client'}
                      className="wb-node"
                      data-selected={selectedNode === 'client'}
                      onClick={() => setSelectedNode('client')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode('client');
                        }
                      }}
                    >
                      <rect x="18" y="71" width="100" height="56" rx="10" className="wb-node-box" />
                      <text x="68" y="94" textAnchor="middle" className="wb-node-title">CLIENT</text>
                      <text x="68" y="112" textAnchor="middle" className="wb-node-sub">thimira.tech</text>
                    </g>

                    {/* Node 2: Cloudflare Edge Hub */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="Inspect Cloudflare Edge Worker node"
                      aria-pressed={selectedNode === 'edge'}
                      className="wb-node wb-node-hub"
                      data-selected={selectedNode === 'edge'}
                      onClick={() => setSelectedNode('edge')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode('edge');
                        }
                      }}
                    >
                      <rect x="182" y="65" width="106" height="68" rx="12" className="wb-node-box" />
                      <text x="235" y="88" textAnchor="middle" className="wb-node-title">CF WORKER</text>
                      <text x="235" y="106" textAnchor="middle" className="wb-node-accent">
                        {probing ? 'PROBING' : `${edgeColo} · 200`}
                      </text>
                      <text x="235" y="121" textAnchor="middle" className="wb-node-sub">api.thimira.tech</text>
                    </g>

                    {/* Node 3: D1 SQLite */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="Inspect Cloudflare D1 SQLite node"
                      aria-pressed={selectedNode === 'd1'}
                      className="wb-node"
                      data-selected={selectedNode === 'd1'}
                      onClick={() => setSelectedNode('d1')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode('d1');
                        }
                      }}
                    >
                      <rect x="374" y="15" width="128" height="46" rx="9" className="wb-node-box" />
                      <text x="438" y="34" textAnchor="middle" className="wb-node-title">D1 SQLITE</text>
                      <text x="438" y="50" textAnchor="middle" className="wb-node-sub">
                        {dbLatency != null ? `${dbLatency}ms · ${displayedCoffee} cups` : 'Edge SQL + Inbox'}
                      </text>
                    </g>

                    {/* Node 4: Workers AI */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="Inspect Cloudflare Workers AI node"
                      aria-pressed={selectedNode === 'ai'}
                      className="wb-node"
                      data-selected={selectedNode === 'ai'}
                      onClick={() => setSelectedNode('ai')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode('ai');
                        }
                      }}
                    >
                      <rect x="374" y="76" width="128" height="46" rx="9" className="wb-node-box" />
                      <text x="438" y="95" textAnchor="middle" className="wb-node-title">WORKERS AI</text>
                      <text x="438" y="111" textAnchor="middle" className="wb-node-sub">LLaMA 3.3 70B</text>
                    </g>

                    {/* Node 5: Upstream Sync */}
                    <g
                      role="button"
                      tabIndex={0}
                      aria-label="Inspect Upstream GitHub and Medium Sync node"
                      aria-pressed={selectedNode === 'origin'}
                      className="wb-node"
                      data-selected={selectedNode === 'origin'}
                      onClick={() => setSelectedNode('origin')}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedNode('origin');
                        }
                      }}
                    >
                      <rect x="374" y="137" width="128" height="46" rx="9" className="wb-node-box" />
                      <text x="438" y="156" textAnchor="middle" className="wb-node-title">ORIGIN SYNC</text>
                      <text x="438" y="172" textAnchor="middle" className="wb-node-sub">
                        {demoStatus ? `NearU ${demoStatus} · GH/RSS` : 'GH · Medium · NearU'}
                      </text>
                    </g>
                  </svg>
                </div>

                <div className="wb-inspector-card">
                  <div className="wb-inspector-copy">
                    <strong className="mono-meta">{nodeInspector.title}</strong>
                    <p>{nodeInspector.detail}</p>
                  </div>
                  {nodeInspector.href ? (
                    <a
                      href={nodeInspector.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wb-inspector-action mono-meta"
                    >
                      <span>{nodeInspector.actionLabel}</span>
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="wb-inspector-action mono-meta"
                      onClick={nodeInspector.onAction}
                    >
                      <span>{nodeInspector.actionLabel}</span>
                      <ChevronRight size={12} aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="wb-probe-bar">
                  <button
                    type="button"
                    className="wb-probe-btn mono-meta"
                    onClick={handleLiveProbe}
                    disabled={probing}
                  >
                    <Zap size={12} aria-hidden="true" />
                    <span>{probing ? 'Probing live edge…' : 'Fire Live Edge Probe'}</span>
                  </button>

                  <div className="wb-spark-wrap mono-meta" aria-live="polite">
                    {probeHistory.length > 0 ? (
                      <>
                        <div className="wb-spark-bars" aria-hidden="true">
                          {probeHistory.map((ms, idx) => (
                            <span
                              key={`${ms}-${idx}`}
                              style={{ height: `${Math.max(22, Math.min(100, Math.round((ms / maxSpark) * 100)))}%` }}
                            />
                          ))}
                        </div>
                        <span>{lastProbeRtt}ms RTT</span>
                      </>
                    ) : (
                      <span>{dbLatency != null ? `D1 ${dbLatency}ms · click to trace` : 'Real GET /api/health'}</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: TUI LIVE PULSE */}
            {activeTab === 'pulse' && (
              <div
                id="wb-panel-pulse"
                role="tabpanel"
                aria-labelledby="wb-tab-pulse"
                className="wb-pulse-panel"
              >
                <div className="wb-tui-gauges">
                  <div className="wb-tui-tile">
                    <span className="wb-tui-label mono-meta">
                      <Globe size={11} aria-hidden="true" /> EDGE PoP
                    </span>
                    <strong className="mono-meta">{health?.ok ? `${edgeColo} · 200` : 'api.thimira.tech'}</strong>
                    <div className="wb-tui-meter" aria-hidden="true">
                      <span style={{ width: health?.ok ? '100%' : '35%' }} />
                    </div>
                  </div>
                  <div className="wb-tui-tile">
                    <span className="wb-tui-label mono-meta">
                      <Database size={11} aria-hidden="true" /> D1 QUERY
                    </span>
                    <strong className="mono-meta">{dbLatency != null ? `${dbLatency} ms` : 'SQLite Edge'}</strong>
                    <div className="wb-tui-meter" aria-hidden="true">
                      <span
                        style={{
                          width: dbLatency != null ? `${Math.max(16, Math.min(100, Math.round((dbLatency / 120) * 100)))}%` : '28%',
                        }}
                      />
                    </div>
                  </div>
                  <div className="wb-tui-tile">
                    <span className="wb-tui-label mono-meta">
                      <Cpu size={11} aria-hidden="true" /> NEARU
                    </span>
                    <strong className="mono-meta">
                      {demoStatus ? `${demoStatus} · ${demoLatency}ms` : 'nearusab.me'}
                    </strong>
                    <div className="wb-tui-meter" aria-hidden="true">
                      <span style={{ width: demoStatus ? '92%' : '40%' }} />
                    </div>
                  </div>
                </div>

                <div className="wb-pulse-section">
                  <div className="wb-pulse-head mono-meta">
                    <span>
                      <GitCommit size={12} aria-hidden="true" /> RECENT GITHUB REPOS
                    </span>
                    {activity?.github?.publicRepos != null && (
                      <span>{activity.github.publicRepos} public</span>
                    )}
                  </div>

                  {activity?.github?.recentRepos?.length > 0 ? (
                    <div className="wb-repo-list">
                      {activity.github.recentRepos.slice(0, 3).map((repo) => (
                        <a
                          key={repo.name}
                          href={repo.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wb-repo-row"
                        >
                          <span className="wb-repo-name mono-meta">
                            <GitBranch size={11} aria-hidden="true" />
                            <span>{repo.name}</span>
                          </span>
                          <span className="wb-repo-meta mono-meta">
                            {repo.language && <em>{repo.language}</em>}
                            <span>{formatShortDate(repo.pushedAt)}</span>
                            <ArrowUpRight size={11} aria-hidden="true" />
                          </span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="wb-pulse-empty mono-meta">
                      Live GitHub repository feed syncs automatically via 10-minute Cloudflare D1 cache.
                    </p>
                  )}
                </div>

                <div className="wb-pulse-section wb-pulse-rss">
                  <div className="wb-pulse-head mono-meta">
                    <span>
                      <Newspaper size={12} aria-hidden="true" /> LATEST MEDIUM RSS
                    </span>
                    <span className="wb-rss-pill">SYNCED</span>
                  </div>
                  {activity?.medium?.articles?.[0] ? (
                    <a
                      href={activity.medium.articles[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="wb-rss-link"
                    >
                      <span>{activity.medium.articles[0].title}</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="wb-rss-link"
                      onClick={() => jumpTo('publications')}
                    >
                      <span>View 7 engineering deep-dives on Medium</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="workbench-footer mono-meta">
            <span className="wb-footer-status">
              <Sparkles size={11} aria-hidden="true" />
              <span>Workers AI · Cloudflare D1 · Edge API</span>
            </span>
            {onOpenConsole && (
              <button
                type="button"
                className="wb-footer-kbd"
                onClick={onOpenConsole}
                aria-label="Open full engineering console"
              >
                <kbd>
                  <Command size={10} aria-hidden="true" />
                  <span>K</span>
                </kbd>
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
