import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import { API_DOCS_URL, API_HOST, fetchHealth } from '../services/portfolioApi';
import { getColomboTime, HERO_QUICK_COMMANDS, useEngineeringConsole } from '../hooks/useEngineeringConsole';
import { toSafeHref } from '../utils/safeHref';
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

function getReducedMotion() {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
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
  const tiltRef = useRef(null);
  const inputRef = useRef(null);
  const outputRef = useRef(null);
  const tabRefs = useRef([]);
  const toastTimer = useRef(null);
  const probeTimer = useRef(null);
  const boundsRef = useRef(null);
  const finePointerRef = useRef(false);
  const rafRef = useRef(0);
  const mountedRef = useRef(true);

  const [activeTab, setActiveTab] = useState('terminal');
  const [selectedNode, setSelectedNode] = useState('edge');
  const [probing, setProbing] = useState(false);
  const [probeHistory, setProbeHistory] = useState([]);
  const [lastProbeRtt, setLastProbeRtt] = useState(null);
  const [islandToast, setIslandToast] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [clock, setClock] = useState(getColomboTime);

  const [reduced, setReduced] = useState(getReducedMotion);
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(() => (typeof document !== 'undefined' ? !document.hidden : true));

  const running = !paused && !reduced && inView && visible;

  const showToast = useCallback((message) => {
    clearTimeout(toastTimer.current);
    setIslandToast(message);
    toastTimer.current = setTimeout(() => {
      if (mountedRef.current) setIslandToast('');
    }, 2800);
  }, []);

  const initialEntries = useMemo(() => [{ id: 'hero-boot', kind: 'boot' }], []);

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
    mountedRef.current = true;
    const preference = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    const fineQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: hover) and (pointer: fine)')
      : null;
    finePointerRef.current = Boolean(fineQuery?.matches);

    const onPreference = () => setReduced(Boolean(preference?.matches));
    const onFineChange = () => { finePointerRef.current = Boolean(fineQuery?.matches); };
    const onVisibility = () => setVisible(!document.hidden);
    const onResize = () => { boundsRef.current = null; };

    preference?.addEventListener?.('change', onPreference);
    fineQuery?.addEventListener?.('change', onFineChange);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('resize', onResize, { passive: true });

    const observer =
      window.IntersectionObserver &&
      new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)));
    if (observer && sceneRef.current) observer.observe(sceneRef.current);

    return () => {
      mountedRef.current = false;
      preference?.removeEventListener?.('change', onPreference);
      fineQuery?.removeEventListener?.('change', onFineChange);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      observer?.disconnect();
      clearTimeout(toastTimer.current);
      clearTimeout(probeTimer.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Pause 30s Colombo clock updates when hidden or offscreen.
  useEffect(() => {
    if (!inView || !visible) return undefined;
    setClock(getColomboTime());
    const tick = setInterval(() => setClock(getColomboTime()), 30000);
    return () => clearInterval(tick);
  }, [inView, visible]);

  const resetTilt = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (tiltRef.current) {
      tiltRef.current.style.setProperty('--rx', '0deg');
      tiltRef.current.style.setProperty('--ry', '0deg');
    }
  }, []);

  useEffect(() => {
    if (!running || inputFocused) {
      resetTilt();
    }
  }, [running, inputFocused, resetTilt]);

  useEffect(() => {
    if (outputRef.current && activeTab === 'terminal') {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [entries, activeTab]);

  const handlePointerEnter = () => {
    if (sceneRef.current) {
      boundsRef.current = sceneRef.current.getBoundingClientRect();
    }
  };

  const handlePointerMove = (event) => {
    if (!running || inputFocused || event.pointerType === 'touch' || !finePointerRef.current) {
      return;
    }
    const bounds = boundsRef.current || sceneRef.current?.getBoundingClientRect();
    if (!bounds || bounds.width <= 0 || bounds.height <= 0) return;
    boundsRef.current = bounds;
    const clientX = event.clientX;
    const clientY = event.clientY;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      const nx = Math.max(0, Math.min(1, (clientX - bounds.left) / bounds.width));
      const ny = Math.max(0, Math.min(1, (clientY - bounds.top) / bounds.height));
      const rx = ((ny - 0.5) * -4).toFixed(2);
      const ry = ((nx - 0.5) * 5.2).toFixed(2);
      if (tiltRef.current) {
        tiltRef.current.style.setProperty('--rx', `${rx}deg`);
        tiltRef.current.style.setProperty('--ry', `${ry}deg`);
      }
    });
  };

  const handlePointerLeave = () => {
    boundsRef.current = null;
    resetTilt();
  };

  const jumpTo = useCallback((id) => {
    const target = document.getElementById(id);
    if (target?.tagName === 'DETAILS') target.open = true;
    target?.scrollIntoView({
      behavior: getReducedMotion() ? 'auto' : 'smooth',
    });
  }, []);

  const handleIslandBrew = async () => {
    if (!onBrewCoffee) return;
    const result = await onBrewCoffee();
    if (!mountedRef.current) return;
    if (result?.synced) {
      showToast(`Brewed cup #${result.count} → D1 synced`);
    } else if (result?.rateLimited) {
      showToast('Kettle cooling down (rate limit)');
    } else {
      showToast(`Brewed cup #${result?.count ?? coffeeCount + 1} (local)`);
    }
  };

  const handleIslandTheme = () => {
    onToggleTheme?.();
    showToast(isDarkMode ? 'Lighting → daylight mode' : 'Lighting → dark studio mode');
  };

  const handleLiveProbe = async () => {
    if (probing) return;
    setProbing(true);
    setSelectedNode('edge');
    showToast(`Probing ${API_HOST} ...`);
    const started = performance.now();
    const res = await fetchHealth();
    const rtt = Math.max(1, Math.round(performance.now() - started));
    if (!mountedRef.current) return;

    if (res.ok && res.data) {
      onHealthUpdate?.(res.data);
      setLastProbeRtt(rtt);
      setProbeHistory((prev) => [...prev.slice(-5), rtt]);
      showToast(`200 OK · ${rtt}ms RTT · ${res.data.edge?.colo || 'EDGE'}`);
    } else {
      showToast('Edge probe unavailable — retry shortly');
    }

    clearTimeout(probeTimer.current);
    probeTimer.current = setTimeout(() => {
      if (mountedRef.current) setProbing(false);
    }, 900);
  };

  const handleTabKeyDown = (event, index) => {
    const last = WORKBENCH_TABS.length - 1;
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = index === last ? 0 : index + 1;
    else if (event.key === 'ArrowLeft') nextIndex = index === 0 ? last : index - 1;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = last;
    if (nextIndex !== null) {
      event.preventDefault();
      setActiveTab(WORKBENCH_TABS[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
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
  const hasLiveRss = Boolean(activity?.medium?.articles?.length);
  const edgeStatusLabel = probing
    ? 'PROBING'
    : health?.ok
      ? `${edgeColo} · 200`
      : health
        ? 'DEGRADED'
        : 'READY';

  const nodeInspector = {
    client: {
      title: 'Browser Client · www.thimira.tech',
      detail: `React 18 + Vite 8 frontend over Vercel Edge. Sends zero-tracker requests directly to ${API_HOST}.`,
      actionLabel: 'Run ping in Terminal',
      onAction: () => {
        setActiveTab('terminal');
        execute('ping');
      },
    },
    edge: {
      title: health?.ok ? `Cloudflare Worker · ${edgeColo} PoP` : `Cloudflare Worker · ${API_HOST}`,
      detail: health?.ok
        ? `Zero-dependency TypeScript router running on Cloudflare Edge (${edgeColo}). Last health check 200 OK with OpenAPI 3.1 docs.`
        : 'Zero-dependency TypeScript Worker serving /api/health, /api/ask, /api/activity, /api/pings, and /api/contact.',
      href: API_DOCS_URL,
      actionLabel: 'Open /docs',
    },
    d1: {
      title: `Cloudflare D1 SQLite${dbLatency != null ? ` · ${dbLatency}ms` : ''}`,
      detail: `Edge SQLite backing global coffee (${displayedCoffee} brewed), anonymous city pings, D1 TTL cache, atomic rate limits, and contact inbox.`,
      actionLabel: 'Brew cup in D1',
      onAction: handleIslandBrew,
    },
    ai: {
      title: 'Workers AI · LLaMA 3.3 70B',
      detail: 'Grounded recruiter Q&A constrained strictly to Thimira’s verified CV projects, awards, and résumés with clickable source citations.',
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
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={tiltRef} className="workbench-tilt">
        {/* Dynamic Island-style Live Telemetry Pill */}
        <div
          className="workbench-island"
          data-expanded={Boolean(islandToast || probing)}
          role="region"
          aria-label="Live edge status island"
        >
          <div className="island-primary-row">
            <span className="island-beacon-group mono-meta">
              <span className="island-dot" data-online={Boolean(health?.ok)} aria-hidden="true" />
              <span>
                {probing
                  ? 'PROBING…'
                  : health?.ok
                    ? `${edgeColo} · ${dbLatency != null ? `${dbLatency}ms` : '200 OK'}`
                    : API_HOST.toUpperCase()}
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
                  aria-label={`Brew workbench coffee (${displayedCoffee} brewed)`}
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
                  aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-pressed={isDarkMode}
                  title="Toggle color theme"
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
              {WORKBENCH_TABS.map((tab, index) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => { tabRefs.current[index] = el; }}
                    type="button"
                    role="tab"
                    id={`wb-tab-${tab.id}`}
                    tabIndex={active ? 0 : -1}
                    aria-selected={active}
                    aria-controls={`wb-panel-${tab.id}`}
                    className="workbench-tab mono-meta"
                    data-active={active}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    <Icon size={12} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="workbench-body" data-tab={activeTab}>
            {/* TAB 1: LIVE EMBEDDED TERMINAL */}
            {activeTab === 'terminal' && (
              <div
                id="wb-panel-terminal"
                role="tabpanel"
                aria-labelledby="wb-tab-terminal"
                className="wb-terminal-panel"
              >
                <div className="wb-quick-bar-wrap">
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
                    viewBox="0 0 520 202"
                    className="wb-trace-svg"
                    fill="none"
                    role="group"
                    aria-label="Interactive edge request topology from browser through Cloudflare Worker to D1, Workers AI, and upstream feeds"
                  >
                    <defs>
                      <pattern id="wb-dot-grid" width="16" height="16" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="0.85" className="wb-grid-dot" />
                      </pattern>
                    </defs>
                    <rect width="520" height="202" fill="url(#wb-dot-grid)" />

                    {/* Base traces */}
                    <path d="M 118 101 C 148 101, 152 101, 182 101" className="wb-trace-base" />
                    <path d="M 288 101 C 330 101, 332 39, 374 39" className="wb-trace-base" />
                    <path d="M 288 101 C 330 101, 332 101, 374 101" className="wb-trace-base" />
                    <path d="M 288 101 C 330 101, 332 163, 374 163" className="wb-trace-base" />

                    {/* Directional packet streams (animated on entrance & active probing) */}
                    <path d="M 118 101 C 148 101, 152 101, 182 101" className="wb-packet-stream wb-stream-main" />
                    <path d="M 288 101 C 330 101, 332 39, 374 39" className="wb-packet-stream wb-stream-d1" />
                    <path d="M 288 101 C 330 101, 332 101, 374 101" className="wb-packet-stream wb-stream-ai" />
                    <path d="M 288 101 C 330 101, 332 163, 374 163" className="wb-packet-stream wb-stream-origin" />

                    {/* Edge radar halo */}
                    <circle cx="235" cy="101" r="46" className="wb-edge-halo" />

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
                      <rect x="14" y="69" width="108" height="64" rx="12" className="wb-node-focus-ring" />
                      <rect x="18" y="73" width="100" height="56" rx="10" className="wb-node-box" />
                      <text x="68" y="96" textAnchor="middle" className="wb-node-title">CLIENT</text>
                      <text x="68" y="114" textAnchor="middle" className="wb-node-sub">thimira.tech</text>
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
                      <rect x="178" y="63" width="114" height="76" rx="14" className="wb-node-focus-ring" />
                      <rect x="182" y="67" width="106" height="68" rx="12" className="wb-node-box" />
                      <text x="235" y="90" textAnchor="middle" className="wb-node-title">CF WORKER</text>
                      <text x="235" y="108" textAnchor="middle" className="wb-node-accent">
                        {edgeStatusLabel}
                      </text>
                      <text x="235" y="124" textAnchor="middle" className="wb-node-sub">{API_HOST}</text>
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
                      <rect x="370" y="12" width="136" height="54" rx="11" className="wb-node-focus-ring" />
                      <rect x="374" y="16" width="128" height="46" rx="9" className="wb-node-box" />
                      <text x="438" y="35" textAnchor="middle" className="wb-node-title">D1 SQLITE</text>
                      <text x="438" y="52" textAnchor="middle" className="wb-node-sub">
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
                      <rect x="370" y="74" width="136" height="54" rx="11" className="wb-node-focus-ring" />
                      <rect x="374" y="78" width="128" height="46" rx="9" className="wb-node-box" />
                      <text x="438" y="97" textAnchor="middle" className="wb-node-title">WORKERS AI</text>
                      <text x="438" y="114" textAnchor="middle" className="wb-node-sub">LLaMA 3.3 70B</text>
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
                      <rect x="370" y="136" width="136" height="54" rx="11" className="wb-node-focus-ring" />
                      <rect x="374" y="140" width="128" height="46" rx="9" className="wb-node-box" />
                      <text x="438" y="159" textAnchor="middle" className="wb-node-title">ORIGIN SYNC</text>
                      <text x="438" y="176" textAnchor="middle" className="wb-node-sub">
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
                      href={toSafeHref(nodeInspector.href)}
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
                    <strong className="mono-meta">{health?.ok ? `${edgeColo} · 200` : 'Standby'}</strong>
                    <div className="wb-tui-meter" aria-hidden="true">
                      <span style={{ width: health?.ok ? '100%' : '0%' }} />
                    </div>
                  </div>
                  <div className="wb-tui-tile">
                    <span className="wb-tui-label mono-meta">
                      <Database size={11} aria-hidden="true" /> D1 QUERY
                    </span>
                    <strong className="mono-meta">{dbLatency != null ? `${dbLatency} ms` : 'Awaiting probe'}</strong>
                    <div className="wb-tui-meter" aria-hidden="true">
                      <span
                        style={{
                          width: dbLatency != null ? `${Math.max(16, Math.min(100, Math.round((dbLatency / 120) * 100)))}%` : '0%',
                        }}
                      />
                    </div>
                  </div>
                  <div className="wb-tui-tile">
                    <span className="wb-tui-label mono-meta">
                      <Cpu size={11} aria-hidden="true" /> NEARU
                    </span>
                    <strong className="mono-meta">
                      {demoStatus
                        ? demoLatency != null
                          ? `${demoStatus} · ${demoLatency}ms`
                          : `HTTP ${demoStatus}`
                        : 'nearusab.me'}
                    </strong>
                    <div className="wb-tui-meter" aria-hidden="true">
                      <span style={{ width: demoStatus ? '92%' : '0%' }} />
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
                          href={toSafeHref(repo.url)}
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
                    <span className="wb-rss-pill" data-synced={hasLiveRss}>
                      {hasLiveRss ? 'SYNCED' : 'CURATED'}
                    </span>
                  </div>
                  {hasLiveRss ? (
                    <a
                      href={toSafeHref(activity.medium.articles[0].url)}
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
                      <span>View {data.publications.length} engineering deep-dives on Medium</span>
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
      </div>
    </div>
  );
}
