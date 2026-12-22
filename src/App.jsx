import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import portfolioData from './data/portfolio';
import { PortfolioAbout, PortfolioCertifications, PortfolioHero, PortfolioNav, PortfolioProjects } from './components/PortfolioSections';
import { AchievementsAwards, Contact, ExperienceTimeline, Footer, ScrollToTop } from './components/SupportingSections';
import AmbientBackground from './components/AmbientBackground';
import { brewCoffeeRemote, fetchActivity, fetchHealth } from './services/portfolioApi';
import './lively.css';

const EngineeringConsole = lazy(() => import('./components/EngineeringConsole'));
const LiveEdgePanel = lazy(() => import('./components/LiveEdgePanel'));

const COPY_LABELS = {
  email: 'Email address',
  phone: 'Phone number',
  whatsapp: 'WhatsApp number',
};

function readStoredCoffeeCount() {
  try {
    const stored = parseInt(localStorage.getItem('portfolio_coffee_count') || '0', 10);
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

function writeStoredCoffeeCount(value) {
  try {
    localStorage.setItem('portfolio_coffee_count', String(value));
  } catch {
    /* Ignore storage failures. */
  }
}

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)').matches
        : false;
    } catch {
      return false;
    }
  });
  const [copiedType, setCopiedType] = useState(null);
  const [copyFeedback, setCopyFeedback] = useState('');
  const copyReset = useRef(null);
  const appShellRef = useRef(null);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [initialConsoleCommand, setInitialConsoleCommand] = useState('');
  const [activity, setActivity] = useState(null);
  const [health, setHealth] = useState(null);
  const [coffeeCount, setCoffeeCount] = useState(readStoredCoffeeCount);
  const coffeeCountRef = useRef(coffeeCount);
  coffeeCountRef.current = coffeeCount;

  const reconcileCoffeeCount = useCallback((candidate) => {
    if (typeof candidate !== 'number' || !Number.isFinite(candidate)) return coffeeCountRef.current;
    const synced = Math.max(coffeeCountRef.current, candidate);
    coffeeCountRef.current = synced;
    writeStoredCoffeeCount(synced);
    setCoffeeCount(synced);
    return synced;
  }, []);

  const handleHealthUpdate = useCallback(
    (nextHealth) => {
      if (!nextHealth) return;
      setHealth(nextHealth);
      if (typeof nextHealth.desk?.coffeeCount === 'number') {
        reconcileCoffeeCount(nextHealth.desk.coffeeCount);
      }
    },
    [reconcileCoffeeCount]
  );

  // Fetch health (which includes desk.coffeeCount) and activity independently to avoid waterfall blocking.
  useEffect(() => {
    let active = true;
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

    fetchHealth({ signal: controller?.signal }).then((healthRes) => {
      if (!active) return;
      if (healthRes.ok && healthRes.data) {
        handleHealthUpdate(healthRes.data);
      }
    });

    fetchActivity({ signal: controller?.signal }).then((activityRes) => {
      if (!active) return;
      if (activityRes.ok && activityRes.data) {
        setActivity(activityRes.data);
      }
    });

    return () => {
      active = false;
      controller?.abort();
    };
  }, [handleHealthUpdate]);

  useEffect(() => {
    const page = document.documentElement;
    const onKey = (event) => {
      if (event.key === 'Tab') page.setAttribute('data-keyboard-navigation', '');
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setConsoleOpen((value) => !value);
      }
    };
    const onPointer = () => page.removeAttribute('data-keyboard-navigation');
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPointer);
      page.removeAttribute('data-keyboard-navigation');
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDarkMode ? '#171714' : '#ece4d6');
    try { localStorage.setItem('theme', isDarkMode ? 'dark' : 'light'); } catch { /* The theme still works without storage. */ }
  }, [isDarkMode]);

  useEffect(() => {
    const shell = appShellRef.current;
    if (!shell) return;
    if (consoleOpen) {
      shell.setAttribute('inert', '');
      shell.setAttribute('aria-hidden', 'true');
    } else {
      shell.removeAttribute('inert');
      shell.removeAttribute('aria-hidden');
    }
  }, [consoleOpen]);

  useEffect(() => {
    const openDetailsForHash = () => {
      const hashId = window.location.hash.slice(1);
      if (!hashId) return;
      const target = document.getElementById(hashId);
      if (!target) return;
      if (target.tagName === 'DETAILS') {
        target.open = true;
      }
      target.scrollIntoView();
    };
    openDetailsForHash();
    window.addEventListener('hashchange', openDetailsForHash);
    return () => window.removeEventListener('hashchange', openDetailsForHash);
  }, []);

  useEffect(() => () => clearTimeout(copyReset.current), []);

  const toggleDarkMode = useCallback(() => setIsDarkMode((value) => !value), []);

  const openConsoleWith = useCallback((cmd = '') => {
    if (cmd) setInitialConsoleCommand(cmd);
    setConsoleOpen(true);
  }, []);

  const openDefaultConsole = useCallback(() => openConsoleWith(''), [openConsoleWith]);
  const closeConsole = useCallback(() => setConsoleOpen(false), []);
  const clearInitialCommand = useCallback(() => setInitialConsoleCommand(''), []);

  const brewCoffee = useCallback(async () => {
    const optimistic = coffeeCountRef.current + 1;
    coffeeCountRef.current = optimistic;
    writeStoredCoffeeCount(optimistic);
    setCoffeeCount(optimistic);

    const res = await brewCoffeeRemote();
    if (res.ok && typeof res.data?.count === 'number') {
      const synced = reconcileCoffeeCount(res.data.count);
      return { count: synced, synced: true, rateLimited: false };
    }
    if (res.status === 429) {
      return {
        count: coffeeCountRef.current,
        synced: false,
        rateLimited: true,
        error: res.data?.error || 'Rate limit reached for brewing coffee.',
      };
    }
    return { count: optimistic, synced: false, rateLimited: false };
  }, [reconcileCoffeeCount]);

  const copyToClipboard = useCallback(async (text, type) => {
    clearTimeout(copyReset.current);
    setCopiedType(null);
    setCopyFeedback('');
    const label = COPY_LABELS[type] || 'Contact value';
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setCopyFeedback(`${label} copied.`);
      copyReset.current = setTimeout(() => {
        setCopiedType(null);
        setCopyFeedback('');
      }, 2500);
      return true;
    } catch {
      setCopyFeedback(`Could not copy. Select the ${label.toLowerCase()} and copy it manually.`);
      return false;
    }
  }, []);

  const copyEmail = useCallback(
    () => copyToClipboard(portfolioData.contact.email, 'email'),
    [copyToClipboard]
  );

  return (
    <div className="portfolio">
      <div ref={appShellRef} className="portfolio-shell">
        <AmbientBackground />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <PortfolioNav
          isDarkMode={isDarkMode}
          toggleDarkMode={toggleDarkMode}
          resumes={portfolioData.resumes}
          onOpenConsole={openDefaultConsole}
        />
        <main id="main-content" className="page-container" tabIndex={-1}>
          <PortfolioHero
            data={portfolioData}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleDarkMode}
            onOpenConsole={openDefaultConsole}
            coffeeCount={coffeeCount}
            onBrewCoffee={brewCoffee}
            onCopyEmail={copyEmail}
            health={health}
            activity={activity}
            onHealthUpdate={handleHealthUpdate}
          />
          <PortfolioProjects projects={portfolioData.projects} />
          <PortfolioAbout data={portfolioData.about} profilePicUrl={portfolioData.profilePicUrl} />
          <ExperienceTimeline data={portfolioData.timeline} />
          <AchievementsAwards
            data={portfolioData.achievements}
            publications={portfolioData.publications}
            liveArticles={activity?.medium?.articles}
          />
          <PortfolioCertifications data={portfolioData.certifications} />
          <Contact
            data={portfolioData.contact}
            socialLinks={portfolioData.socialLinks}
            copyToClipboard={copyToClipboard}
            copiedType={copiedType}
            copyFeedback={copyFeedback}
          />
        </main>
        <div className="page-container">
          <Suspense fallback={null}>
            <LiveEdgePanel
              coffeeCount={coffeeCount}
              health={health}
              activity={activity}
              onBrewCoffee={brewCoffee}
              onAskPrompt={openConsoleWith}
            />
          </Suspense>
          <Footer data={portfolioData} onOpenConsole={openDefaultConsole} />
        </div>
        <ScrollToTop />
      </div>
      {consoleOpen && (
        <Suspense fallback={null}>
          <EngineeringConsole
            open={consoleOpen}
            initialCommand={initialConsoleCommand}
            onClearInitialCommand={clearInitialCommand}
            onClose={closeConsole}
            data={portfolioData}
            isDarkMode={isDarkMode}
            onToggleTheme={toggleDarkMode}
            coffeeCount={coffeeCount}
            onBrewCoffee={brewCoffee}
            onCopyEmail={copyEmail}
            onHealthUpdate={handleHealthUpdate}
          />
        </Suspense>
      )}
      <Analytics />
    </div>
  );
}
