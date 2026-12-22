import React, { useEffect, useRef, useState } from 'react';
import { Activity, ArrowUpRight, Coffee, GitCommit, MapPin, Radio, Sparkles } from 'lucide-react';
import { API_DOCS_URL, API_HOST, fetchPings, sendVisitorPing } from '../services/portfolioApi';
import { toSafeHref } from '../utils/safeHref';

const CONTINENT_DOTS = [
  // North America
  [44, 42], [56, 38], [68, 42], [80, 40], [92, 46], [52, 52], [64, 54], [76, 54], [88, 56], [62, 66], [74, 66], [84, 72], [90, 82],
  // South America
  [104, 96], [116, 100], [126, 108], [112, 112], [122, 120], [114, 130], [110, 144], [108, 156],
  // Europe
  [168, 42], [178, 38], [190, 40], [202, 42], [174, 52], [186, 52], [198, 52], [210, 50],
  // Africa
  [172, 72], [184, 70], [196, 72], [208, 76], [178, 86], [190, 86], [202, 88], [192, 102], [204, 106], [196, 120], [198, 134],
  // Asia
  [222, 44], [236, 40], [250, 42], [264, 42], [280, 44], [296, 46],
  [224, 58], [238, 58], [252, 60], [266, 60], [280, 62], [294, 62],
  [234, 74], [248, 74], [260, 78], [274, 76], [288, 76], [258, 88], [278, 92], [290, 96],
  // Australia
  [292, 122], [304, 124], [316, 126], [300, 136], [312, 136],
];

const HOME_COORDS = { lat: 6.9, lon: 79.9, label: 'Sri Lanka (Home)' };

function projectCoords(lat, lon) {
  const safeLon = Number.isFinite(lon) ? Math.max(-180, Math.min(180, lon)) : 79.9;
  const safeLat = Number.isFinite(lat) ? Math.max(-85, Math.min(85, lat)) : 6.9;
  return {
    x: Math.round(((safeLon + 180) / 360) * 360 * 10) / 10,
    y: Math.round(((90 - safeLat) / 180) * 180 * 10) / 10,
  };
}

const SUGGESTED_PROMPTS = [
  'Summarize Thimira’s .NET & AWS experience',
  'Tell me about Windows Dynamic Island',
  'What did he build on AyurFlow?',
];

export default function LiveEdgePanel({ coffeeCount = 0, health = null, activity = null, onBrewCoffee, onAskPrompt }) {
  const bandRef = useRef(null);
  const fetchedPingsRef = useRef(false);
  const [pingsData, setPingsData] = useState({ pings: [], stats: { total: 0, countries: 0 }, viewer: null });
  const [pingStatus, setPingStatus] = useState('idle');
  const [pingMessage, setPingMessage] = useState('');
  const [brewing, setBrewing] = useState(false);

  // Defer /api/pings fetch until the footer edge band approaches the viewport.
  useEffect(() => {
    let active = true;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

    const loadPings = () => {
      if (fetchedPingsRef.current) return;
      fetchedPingsRef.current = true;
      fetchPings({ signal: controller?.signal }).then((p) => {
        if (active && p.ok && p.data) setPingsData(p.data);
      });
    };

    if (!window.IntersectionObserver || !bandRef.current) {
      loadPings();
      return () => {
        active = false;
        controller?.abort();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadPings();
        }
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(bandRef.current);

    return () => {
      active = false;
      observer.disconnect();
      controller?.abort();
    };
  }, []);

  const handleSendPing = async () => {
    setPingStatus('sending');
    setPingMessage('');
    const res = await sendVisitorPing();
    if (res.ok && res.data?.ping) {
      setPingsData((prev) => ({
        ...prev,
        pings: [res.data.ping, ...prev.pings.filter((p) => p.id !== res.data.ping.id)].slice(0, 36),
        stats: res.data.stats || prev.stats,
      }));
      setPingStatus('done');
      setPingMessage(`Ping logged from ${res.data.ping.city}, ${res.data.ping.country}.`);
    } else if (res.status === 429) {
      setPingStatus('limited');
      setPingMessage(res.data?.error || 'Your city ping was already logged recently.');
    } else {
      setPingStatus('error');
      setPingMessage('Edge API is syncing — try again shortly.');
    }
  };

  const handleCoffeeTileClick = async () => {
    if (!onBrewCoffee || brewing) return;
    setBrewing(true);
    await onBrewCoffee();
    setBrewing(false);
  };

  const homePoint = projectCoords(HOME_COORDS.lat, HOME_COORDS.lon);
  const uniqueCities = [];
  const seen = new Set();
  for (const ping of pingsData.pings || []) {
    const label = `${ping.city}, ${ping.country}`;
    if (!seen.has(label)) {
      seen.add(label);
      uniqueCities.push(label);
    }
    if (uniqueCities.length >= 6) break;
  }

  const displayedCoffee = Math.max(coffeeCount, health?.desk?.coffeeCount ?? 0);

  return (
    <aside ref={bandRef} className="edge-telemetry-band" aria-label="Live edge backend and visitor ping map">
      <div className="edge-band-head">
        <div>
          <p className="edge-eyebrow mono-meta">
            <Radio size={13} aria-hidden="true" />
            <span>LIVE BACKEND · CLOUDFLARE WORKERS + D1 + WORKERS AI</span>
          </p>
          <h2>This portfolio runs on a real edge API.</h2>
        </div>
        <a
          href={toSafeHref(API_DOCS_URL)}
          target="_blank"
          rel="noopener noreferrer"
          className="edge-docs-link mono-meta"
        >
          <span>{API_HOST}/docs</span>
          <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </div>

      <div className="edge-grid">
        <div className="edge-telemetry-col">
          <div className="edge-metrics-row">
            <div className="edge-metric-tile">
              <span className="edge-metric-label mono-meta">
                <Activity size={13} aria-hidden="true" />
                Edge API
              </span>
              <strong className="mono-meta">
                {health?.ok
                  ? `200 OK · ${health.edge?.colo || 'EDGE'}`
                  : API_HOST}
              </strong>
              <small className="mono-meta">
                {health?.database?.ok && health.database.latencyMs != null
                  ? `D1 ${health.database.latencyMs}ms · ${health.desk?.colomboTime || ''} LK`
                  : 'Cloudflare Workers + D1'}
              </small>
            </div>

            {onBrewCoffee ? (
              <button
                type="button"
                className="edge-metric-tile edge-metric-button"
                onClick={handleCoffeeTileClick}
                disabled={brewing}
                aria-label={`Brew a cup of coffee on Cloudflare D1 (${displayedCoffee} brewed)`}
              >
                <span className="edge-metric-label mono-meta">
                  <Coffee size={13} aria-hidden="true" />
                  Workbench Coffee
                </span>
                <strong className="mono-meta">
                  {displayedCoffee} brewed
                </strong>
                <small className="mono-meta">{brewing ? 'Syncing to D1…' : 'Click to brew · D1 synced'}</small>
              </button>
            ) : (
              <div className="edge-metric-tile">
                <span className="edge-metric-label mono-meta">
                  <Coffee size={13} aria-hidden="true" />
                  Workbench Coffee
                </span>
                <strong className="mono-meta">
                  {displayedCoffee} brewed
                </strong>
                <small className="mono-meta">Synced via Cloudflare D1</small>
              </div>
            )}

            <div className="edge-metric-tile">
              <span className="edge-metric-label mono-meta">NearU Probe</span>
              <strong className="mono-meta">
                {health?.demo
                  ? health.demo.ok
                    ? `Online · ${health.demo.status}`
                    : 'Offline'
                  : 'nearusab.me'}
              </strong>
              <small className="mono-meta">
                {health?.demo?.latencyMs != null ? `${health.demo.latencyMs}ms HEAD probe` : '5-min cached check'}
              </small>
            </div>
          </div>

          <div className="edge-activity-card">
            <div className="edge-card-title mono-meta">
              <GitCommit size={14} aria-hidden="true" />
              <span>Live GitHub Pulse · @thimira20011</span>
            </div>
            {activity?.github?.latestPush ? (
              <a
                href={toSafeHref(activity.github.latestPush.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="edge-commit-link"
              >
                <strong className="mono-meta">{activity.github.latestPush.repo}</strong>
                <span>{activity.github.latestPush.message}</span>
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ) : (
              <p className="edge-activity-fallback">
                Synced from GitHub public activity &amp; Medium RSS via 10-minute Cloudflare D1 cache. Run{' '}
                <code className="mono-meta">activity</code> in the terminal to inspect full live feed.
              </p>
            )}
            {activity?.github?.publicRepos != null && (
              <p className="edge-repo-stats mono-meta">
                {activity.github.publicRepos} public repos · {activity.medium?.articles?.length || 0} RSS notes cached
              </p>
            )}
          </div>

          <div className="edge-ai-card">
            <div className="edge-card-title mono-meta">
              <Sparkles size={14} aria-hidden="true" />
              <span>Ask Thimira’s Engineering Brain (Workers AI · LLaMA 3.3)</span>
            </div>
            <div className="edge-prompt-chips">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="edge-prompt-chip"
                  onClick={() => onAskPrompt?.(`ask ${prompt}`)}
                >
                  <span>{prompt}</span>
                  <ArrowUpRight size={13} aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="edge-map-card">
          <div className="edge-map-head">
            <div>
              <span className="edge-card-title mono-meta">
                <MapPin size={14} aria-hidden="true" />
                <span>Spatial Visitor Blueprint</span>
              </span>
              <p className="edge-map-sub">
                Anonymous edge geolocation via <code className="mono-meta">request.cf</code> — city-level only, zero PII stored.
              </p>
            </div>
            <span className="edge-map-stat mono-meta">
              {pingsData.stats?.total || 0} {(pingsData.stats?.total || 0) === 1 ? 'ping' : 'pings'} · {pingsData.stats?.countries || 0} {(pingsData.stats?.countries || 0) === 1 ? 'country' : 'countries'}
            </span>
          </div>

          <div className="edge-map-stage" aria-hidden="true">
            <svg viewBox="0 0 360 180" className="edge-map-svg" fill="none" role="presentation">
              {/* Latitude / longitude blueprint lines */}
              {[45, 90, 135].map((y) => (
                <line key={`lat-${y}`} x1="0" y1={y} x2="360" y2={y} className="edge-map-grid" />
              ))}
              {[90, 180, 270].map((x) => (
                <line key={`lon-${x}`} x1={x} y1="0" x2={x} y2="180" className="edge-map-grid" />
              ))}

              {/* Dot-matrix continents */}
              {CONTINENT_DOTS.map(([cx, cy], idx) => (
                <circle key={idx} cx={cx} cy={cy} r="2.2" className="edge-map-land" />
              ))}

              {/* Visitor pings */}
              {(pingsData.pings || [])
                .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon))
                .map((ping, index) => {
                  const pt = projectCoords(ping.lat, ping.lon);
                  return (
                    <g key={ping.id || `${ping.city}-${index}`}>
                      {index === 0 && <circle cx={pt.x} cy={pt.y} r="7" className="edge-map-pin-halo" />}
                      <circle cx={pt.x} cy={pt.y} r="2.8" className="edge-map-pin" />
                    </g>
                  );
                })}

              {/* Home anchor: Sri Lanka */}
              <circle cx={homePoint.x} cy={homePoint.y} r="5.5" className="edge-map-home-halo" />
              <circle cx={homePoint.x} cy={homePoint.y} r="2.5" className="edge-map-home" />
            </svg>
          </div>

          <div className="edge-map-footer">
            <div className="edge-city-pills mono-meta">
              <span className="edge-city-pill edge-city-home">Home: Ratnapura, LK</span>
              {uniqueCities.map((city) => (
                <span key={city} className="edge-city-pill">
                  {city}
                </span>
              ))}
            </div>
            <div className="edge-ping-action">
              <button
                type="button"
                className="edge-ping-btn mono-meta"
                onClick={handleSendPing}
                disabled={pingStatus === 'sending'}
              >
                <MapPin size={13} aria-hidden="true" />
                <span>{pingStatus === 'sending' ? 'Logging ping…' : 'Ping from my city'}</span>
              </button>
              {pingMessage && (
                <span className="edge-ping-status mono-meta" role="status" aria-live="polite">
                  {pingMessage}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
