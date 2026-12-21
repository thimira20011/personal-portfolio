import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import portfolioData from './data/portfolio';
import { PortfolioAbout, PortfolioCertifications, PortfolioHero, PortfolioNav, PortfolioProjects } from './components/PortfolioSections';
import { AchievementsAwards, Contact, ExperienceTimeline, Footer, ScrollToTop } from './components/SupportingSections';
import AmbientBackground from './components/AmbientBackground';
import EngineeringConsole from './components/EngineeringConsole';
import LiveEdgePanel from './components/LiveEdgePanel';
import { brewCoffeeRemote, fetchActivity, fetchCoffee, fetchHealth } from './services/portfolioApi';
import './lively.css';
import { MotionConfig } from 'motion/react';

export default function App() {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      const saved = localStorage.getItem('theme');
      return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });
  const [copiedType, setCopiedType] = useState(null);
  const [copyFeedback, setCopyFeedback] = useState('');
  const copyReset = useRef(null);
  const [animationsPaused, setAnimationsPaused] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [initialConsoleCommand, setInitialConsoleCommand] = useState('');
  const [activity, setActivity] = useState(null);
  const [health, setHealth] = useState(null);
  const [coffeeCount, setCoffeeCount] = useState(() => {
    try {
      const stored = parseInt(localStorage.getItem('portfolio_coffee_count') || '0', 10);
      return Number.isFinite(stored) && stored > 0 ? stored : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    let active = true;
    Promise.all([fetchCoffee(), fetchActivity(), fetchHealth()]).then(([coffeeRes, activityRes, healthRes]) => {
      if (!active) return;
      if (coffeeRes.ok && typeof coffeeRes.data?.count === 'number') {
        setCoffeeCount((prev) => {
          const synced = Math.max(prev, coffeeRes.data.count);
          try { localStorage.setItem('portfolio_coffee_count', String(synced)); } catch { /* Ignore storage failures. */ }
          return synced;
        });
      }
      if (activityRes.ok && activityRes.data) {
        setActivity(activityRes.data);
      }
      if (healthRes.ok && healthRes.data) {
        setHealth(healthRes.data);
      }
    });
    return () => { active = false; };
  }, []);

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
    if (window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  }, []);

  useEffect(() => () => clearTimeout(copyReset.current), []);

  const toggleDarkMode = useCallback(() => setIsDarkMode((value) => !value), []);

  const openConsoleWith = useCallback((cmd = '') => {
    if (cmd) setInitialConsoleCommand(cmd);
    setConsoleOpen(true);
  }, []);

  const brewCoffee = useCallback(() => {
    let nextValue = 1;
    setCoffeeCount((prev) => {
      nextValue = prev + 1;
      try { localStorage.setItem('portfolio_coffee_count', String(nextValue)); } catch { /* Ignore storage failures. */ }
      return nextValue;
    });
    brewCoffeeRemote().then((res) => {
      if (res.ok && typeof res.data?.count === 'number') {
        setCoffeeCount(res.data.count);
        try { localStorage.setItem('portfolio_coffee_count', String(res.data.count)); } catch { /* Ignore storage failures. */ }
      }
    });
    return nextValue;
  }, []);

  const copyToClipboard = useCallback(async (text, type) => {
    clearTimeout(copyReset.current);
    setCopiedType(null);
    setCopyFeedback('');
    const label = { email: 'Email address', phone: 'Phone number', whatsapp: 'WhatsApp number' }[type];
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setCopyFeedback(`${label} copied.`);
      copyReset.current = setTimeout(() => {
        setCopiedType(null);
        setCopyFeedback('');
      }, 2500);
    } catch {
      setCopyFeedback(`Could not copy. Select the ${label.toLowerCase()} and copy it manually.`);
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user"><div className="portfolio">
      <AmbientBackground isDarkMode={isDarkMode} paused={animationsPaused} />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <PortfolioNav
        isDarkMode={isDarkMode}
        toggleDarkMode={toggleDarkMode}
        resumes={portfolioData.resumes}
        animationsPaused={animationsPaused}
        onToggleAnimations={() => setAnimationsPaused((value) => !value)}
        onOpenConsole={() => openConsoleWith('')}
      />
      <main id="main-content" className="page-container" tabIndex={-1}>
        <PortfolioHero
          data={portfolioData}
          animationsPaused={animationsPaused}
          isDarkMode={isDarkMode}
          onToggleTheme={toggleDarkMode}
          onOpenConsole={() => openConsoleWith('')}
          coffeeCount={coffeeCount}
          onBrewCoffee={brewCoffee}
          onCopyEmail={() => copyToClipboard(portfolioData.contact.email, 'email')}
          health={health}
          activity={activity}
          onHealthUpdate={setHealth}
        />
        <PortfolioProjects projects={portfolioData.projects} animationsPaused={animationsPaused} />
        <PortfolioAbout data={portfolioData.about} profilePicUrl={portfolioData.profilePicUrl} />
        <ExperienceTimeline data={portfolioData.timeline} />
        <AchievementsAwards
          data={portfolioData.achievements}
          publications={portfolioData.publications}
          liveArticles={activity?.medium?.articles}
        />
        <PortfolioCertifications data={portfolioData.certifications} />
        <Contact data={portfolioData.contact} socialLinks={portfolioData.socialLinks} copyToClipboard={copyToClipboard} copiedType={copiedType} copyFeedback={copyFeedback} />
      </main>
      <div className="page-container">
        <LiveEdgePanel coffeeCount={coffeeCount} health={health} activity={activity} onAskPrompt={openConsoleWith} />
        <Footer data={portfolioData} onOpenConsole={() => openConsoleWith('')} />
      </div>
      <ScrollToTop />
      <EngineeringConsole
        open={consoleOpen}
        initialCommand={initialConsoleCommand}
        onClearInitialCommand={() => setInitialConsoleCommand('')}
        onClose={() => setConsoleOpen(false)}
        data={portfolioData}
        isDarkMode={isDarkMode}
        onToggleTheme={toggleDarkMode}
        coffeeCount={coffeeCount}
        onBrewCoffee={brewCoffee}
        onCopyEmail={() => copyToClipboard(portfolioData.contact.email, 'email')}
        onHealthUpdate={setHealth}
      />
      <Analytics />
    </div></MotionConfig>
  );
}
