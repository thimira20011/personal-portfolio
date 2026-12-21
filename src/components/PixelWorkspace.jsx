import React, { useEffect, useRef, useState } from 'react';
import { motion, useMotionTemplate, useSpring, useTransform } from 'motion/react';

function formatColomboClock() {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    return '';
  }
}

export default function PixelWorkspace({
  paused = false,
  isDarkMode = true,
  onToggleTheme,
  onOpenConsole,
  coffeeCount = 0,
  onBrewCoffee,
}) {
  const sceneRef = useRef(null);
  const imgRef = useRef(null);
  const statusTimer = useRef(null);
  const steamTimer = useRef(null);
  const lampTimer = useRef(null);

  const pointerX = useSpring(0, { mass: 1, stiffness: 100, damping: 20 });
  const pointerY = useSpring(0, { mass: 1, stiffness: 100, damping: 20 });
  const rotateX = useTransform(pointerY, (value) => value * -6);
  const rotateY = useTransform(pointerX, (value) => value * 8);
  const translateX = useTransform(pointerX, (value) => value * 16);
  const translateY = useTransform(pointerY, (value) => value * 10);
  const transform = useMotionTemplate`perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translate3d(${translateX}px, ${translateY}px, 0)`;

  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [inView, setInView] = useState(true);
  const [visible, setVisible] = useState(!document.hidden);
  const [imageReady, setImageReady] = useState(false);
  const [lampPulse, setLampPulse] = useState(false);
  const [steamBurst, setSteamBurst] = useState(false);
  const [deskNote, setDeskNote] = useState('');
  const [clock, setClock] = useState(formatColomboClock);

  const running = !paused && !reduced && inView && visible;
  const interactive = Boolean(onToggleTheme || onBrewCoffee || onOpenConsole);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setImageReady(true);
    }
  }, []);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => setReduced(preference.matches);
    const onVisibility = () => setVisible(!document.hidden);
    preference.addEventListener?.('change', onPreference);
    document.addEventListener('visibilitychange', onVisibility);
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    if (observer) observer.observe(sceneRef.current);
    const tick = setInterval(() => setClock(formatColomboClock()), 30000);
    return () => {
      preference.removeEventListener?.('change', onPreference);
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
      clearInterval(tick);
      clearTimeout(statusTimer.current);
      clearTimeout(steamTimer.current);
      clearTimeout(lampTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!running) {
      pointerX.jump(0);
      pointerY.jump(0);
    }
  }, [running, pointerX, pointerY]);

  const showNote = (message) => {
    clearTimeout(statusTimer.current);
    setDeskNote(message);
    statusTimer.current = setTimeout(() => setDeskNote(''), 3200);
  };

  const handleLampClick = () => {
    onToggleTheme?.();
    clearTimeout(lampTimer.current);
    setLampPulse(true);
    lampTimer.current = setTimeout(() => setLampPulse(false), 650);
    showNote(isDarkMode ? 'Desk lamp switched to daylight.' : 'Desk lamp dimmed for late-night builds.');
  };

  const handleMugClick = () => {
    const next = onBrewCoffee ? onBrewCoffee() : coffeeCount + 1;
    clearTimeout(steamTimer.current);
    setSteamBurst(true);
    steamTimer.current = setTimeout(() => setSteamBurst(false), 1100);
    showNote(`Fresh cup poured · ${next} ${next === 1 ? 'cup' : 'cups'} brewed.`);
  };

  const resetDepth = () => {
    if (!running) {
      pointerX.jump(0);
      pointerY.jump(0);
      return;
    }
    pointerX.set(0);
    pointerY.set(0);
  };

  const moveDepth = (event) => {
    if (!running || event.pointerType === 'touch' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const bounds = sceneRef.current.getBoundingClientRect();
    pointerX.set(Math.max(-0.5, Math.min(0.5, (event.clientX - bounds.left) / bounds.width - 0.5)));
    pointerY.set(Math.max(-0.5, Math.min(0.5, (event.clientY - bounds.top) / bounds.height - 0.5)));
  };

  return (
    <div
      ref={sceneRef}
      className="pixel-workspace"
      data-running={running}
      data-steam-burst={steamBurst}
      onPointerMove={moveDepth}
      onPointerLeave={resetDepth}
    >
      <motion.div className="workspace-art" style={{ transform }}>
        <div className="workspace-scene" data-image-ready={imageReady}>
          <div className="workspace-visual-layer" aria-hidden="true">
            <img
              ref={imgRef}
              className="workspace-image"
              src="/images/pixel-workspace.webp"
              width="960"
              height="640"
              alt=""
              decoding="sync"
              onLoad={() => setImageReady(true)}
              onError={() => setImageReady(true)}
            />
            <span className="lamp-glow-wash" data-pulse={lampPulse} />
            <div className="workspace-screen">
              <div className="screen-code">
                {[52, 82, 37, 64, 45, 92, 70, 58].map((width, index) => (
                  <span className={`screen-code-line code-line-${index}`} key={index}>
                    <i />
                    <b style={{ width: `${width}%` }} />
                  </span>
                ))}
                <span className="monitor-cursor" />
              </div>
            </div>
            <span className="monitor-signal" />
            <span className="coffee-steam steam-one" />
            <span className="coffee-steam steam-two" />
            <span className="coffee-steam steam-three" />
            <span className="workspace-pixel pixel-one" />
            <span className="workspace-pixel pixel-two" />
            <span className="workspace-pixel pixel-three" />
          </div>

          {interactive && (
            <div className="workspace-hotspots" role="group" aria-label="Interactive desk objects">
              {onToggleTheme && (
                <button
                  type="button"
                  className="desk-hotspot hotspot-lamp"
                  onClick={handleLampClick}
                  aria-label={isDarkMode ? 'Toggle desk lamp to light mode' : 'Toggle desk lamp to dark mode'}
                  aria-pressed={!isDarkMode}
                >
                  <span className="hotspot-tooltip mono-meta" aria-hidden="true">
                    {isDarkMode ? 'Lamp · light mode' : 'Lamp · dark mode'}
                  </span>
                </button>
              )}
              {onBrewCoffee && (
                <button
                  type="button"
                  className="desk-hotspot hotspot-mug"
                  onClick={handleMugClick}
                  aria-label={`Refill coffee mug (${coffeeCount} brewed)`}
                >
                  <span className="hotspot-tooltip mono-meta" aria-hidden="true">
                    {coffeeCount > 0 ? `Coffee · ${coffeeCount} brewed` : 'Click to brew coffee'}
                  </span>
                </button>
              )}
              {onOpenConsole && (
                <button
                  type="button"
                  className="desk-hotspot hotspot-monitor"
                  onClick={onOpenConsole}
                  aria-label="Open interactive engineering terminal"
                >
                  <span className="hotspot-tooltip mono-meta" aria-hidden="true">
                    &gt;_ terminal · ⌘K
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </motion.div>

      <div className="workspace-caption">
        <span role="status" aria-live="polite">
          <span className="workspace-status" />
          {deskNote || 'A little corner of my world.'}
        </span>
        <div className="workspace-meta mono-meta">
          {clock && <span title="Sri Lanka Standard Time (UTC+5:30)">LK {clock}</span>}
          {onOpenConsole && (
            <button
              type="button"
              className="workspace-console-chip mono-meta"
              onClick={onOpenConsole}
              aria-label="Open engineering console"
            >
              &gt;_ ⌘K
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
