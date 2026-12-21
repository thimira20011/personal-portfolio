import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Simulate } from 'react-dom/test-utils';
import App from './App';
import { AchievementsAwards, mergePublications } from './components/SupportingSections';
import portfolioData from './data/portfolio';

let container;
let root;
let observers;

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove('dark');
  window.matchMedia = vi.fn((query) => ({ matches: false, media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  observers = [];
  window.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; this.targets = []; observers.push(this); }
    observe(element) { this.targets.push(element); this.callback([{ target: element, isIntersecting: true }]); }
    unobserve() {}
    disconnect() {}
  };
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root.render(<App />));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

test('presents selected projects with internship availability and accurate team contributions', () => {
  expect([...container.querySelectorAll('main > section')].map((section) => section.id)).toEqual(['projects', 'about', 'experience', 'achievements', 'certifications', 'contact']);
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect([...container.querySelectorAll('.selected-project h3')].map((title) => title.textContent)).toEqual([
    expect.stringContaining('NearU'),
    expect.stringContaining('Windows Dynamic Island'),
    expect.stringContaining('GridWalk AI'),
    expect.stringContaining('GreenOps'),
    expect.stringContaining('AyurFlow'),
  ]);
  const wdi = container.querySelector('#project-title-10').closest('article');
  expect(wdi.textContent).toContain('Rust');
  expect(wdi.querySelector('a[href="https://github.com/thimira20011/windows-dynamic-island"]')).not.toBeNull();
  expect(wdi.querySelector('a[href="https://thimira20011.github.io/windows-dynamic-island/"]')).not.toBeNull();
  expect(container.querySelector('.availability').textContent).toContain('internships');
  expect(container.querySelector('#project-title-8').closest('article').textContent).toContain('Built the AI coordination layer');
  expect(container.querySelector('#project-title-8').closest('article').textContent).toContain('three-member team IGNITE');
  const ayurflow = container.querySelector('#project-title-9').closest('article');
  expect(ayurflow.textContent).toContain('As Member A');
  expect(ayurflow.textContent).toContain('In development');
  expect(ayurflow.querySelector('.project-links a').getAttribute('href')).toBe('https://github.com/thimira20011/AyurFlow');
});

test('filters additional projects without duplicating the selected projects', () => {
  expect(container.querySelectorAll('.small-project')).toHaveLength(5);
  const buttons = [...container.querySelectorAll('.project-filters button')];
  act(() => buttons.find((button) => button.textContent === 'AI & Security').click());
  expect(container.querySelectorAll('.small-project')).toHaveLength(1);
  expect(container.querySelector('.small-project h3').textContent).toContain('ShadowSense');
  expect(container.querySelector('.filter-result').textContent).toBe('1 project in AI & Security');
  expect(buttons.find((button) => button.textContent === 'AI & Security').getAttribute('aria-pressed')).toBe('true');
  act(() => buttons.find((button) => button.textContent === '.NET & Cloud').click());
  expect(container.querySelectorAll('.small-project')).toHaveLength(1);
  act(() => buttons.find((button) => button.textContent === 'All').click());
  expect(container.querySelectorAll('.small-project')).toHaveLength(5);
  expect(container.querySelectorAll('.selected-project')).toHaveLength(5);
});

test('persists theme changes and restores the preference after mounting again', () => {
  act(() => container.querySelector('[aria-label="Switch to dark mode"]').click());
  expect(document.documentElement.classList.contains('dark')).toBe(true);
  expect(localStorage.getItem('theme')).toBe('dark');
  expect(container.querySelector('[aria-label="Switch to light mode"]').getAttribute('aria-pressed')).toBe('true');
  act(() => root.unmount());
  root = createRoot(container);
  act(() => root.render(<App />));
  expect(document.documentElement.classList.contains('dark')).toBe(true);
});

test('loads Vercel Analytics once across app remounts', () => {
  const scripts = () => document.head.querySelectorAll('script[data-sdkn="@vercel/analytics/react"]');
  expect(scripts()).toHaveLength(1);
  expect(scripts()[0].defer).toBe(true);
  act(() => root.unmount());
  root = createRoot(container);
  act(() => root.render(<App />));
  expect(scripts()).toHaveLength(1);
});

test('mobile navigation closes on Escape and returns focus to its trigger', () => {
  const button = container.querySelector('[aria-controls="mobile-navigation"]');
  act(() => button.click());
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(container.querySelector('#mobile-navigation')).not.toBeNull();
  act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(container.querySelector('#mobile-navigation')).toBeNull();
  expect(button.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(button);
});

test('offers both current résumés and dismisses the résumé chooser with Escape or an outside pointer', () => {
  const chooser = container.querySelector('.resume-menu');
  const links = [...chooser.querySelectorAll('a')];
  expect(links.map((link) => link.getAttribute('href'))).toEqual(['/cv/Thimira_SE.pdf', '/cv/Thimira_DevOps.pdf']);
  expect(container.querySelector('.hero-buttons .button-primary').getAttribute('href')).toBe('/cv/Thimira_SE.pdf');
  expect(container.querySelector('.hero-cv-alternative a').getAttribute('href')).toBe('/cv/Thimira_DevOps.pdf');
  chooser.open = true;
  act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(chooser.open).toBe(false);
  expect(document.activeElement).toBe(chooser.querySelector('summary'));
  chooser.open = true;
  act(() => document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })));
  expect(chooser.open).toBe(false);
  act(() => container.querySelector('.menu-button').click());
  expect([...container.querySelectorAll('#mobile-navigation a[href$=".pdf"]')].map((link) => link.getAttribute('href'))).toEqual(['/cv/Thimira_SE.pdf', '/cv/Thimira_DevOps.pdf']);
});

test('explains GreenOps with its real architecture and retains the original dashboard screenshot', () => {
  const preview = container.querySelector('[data-project="4"] .greenops-preview');
  expect(preview.querySelectorAll('.greenops-flow li')).toHaveLength(4);
  expect(preview.textContent).toContain('SCI + Roslyn');
  expect(preview.textContent).toContain('Grafana · Prometheus');
  expect(preview.querySelector('.greenops-screenshot a').getAttribute('href')).toBe('/images/project-5.png');
  expect(preview.querySelector('.greenops-screenshot img').getAttribute('alt')).toContain('GreenOps');
});

test('clears stale navigation highlighting when Home enters the active reading area', () => {
  const navObserver = observers.find((observer) => observer.targets.includes(container.querySelector('#home')));
  expect(navObserver).toBeDefined();
  act(() => navObserver.callback([{ target: container.querySelector('#contact'), isIntersecting: true }]));
  expect(container.querySelector('.desktop-links [aria-current]').getAttribute('href')).toBe('#contact');
  act(() => navObserver.callback([{ target: container.querySelector('#home'), isIntersecting: true }]));
  expect(container.querySelector('.desktop-links [aria-current]')).toBeNull();
});

test('one ambient motion control pauses both the workspace and the page background', () => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(container.querySelector('.ambient-background').dataset.running).toBe('true');
  expect(container.querySelector('#home [aria-label*="ambient"]')).toBeNull();
  act(() => container.querySelector('.nav-motion-toggle').click());
  expect(container.querySelector('.ambient-background').dataset.running).toBe('false');
  expect(container.querySelector('.hero-workbench').dataset.running).toBe('false');
  expect(container.querySelector('.architecture').dataset.paused).toBe('true');
  expect(container.querySelector('.nav-motion-toggle').getAttribute('aria-pressed')).toBe('true');
  act(() => container.querySelector('.nav-motion-toggle').click());
  expect(container.querySelector('.ambient-background').dataset.running).toBe('true');
  act(() => container.querySelector('.nav-motion-toggle').click());
  expect(container.querySelector('.ambient-background').dataset.running).toBe('false');
  expect(container.querySelector('.hero-workbench').dataset.running).toBe('false');
});

test('attributes Aurora to the organizer named on the university-level certificate', () => {
  const award = [...container.querySelectorAll('.award-card')].find((card) => card.textContent.includes('Aurora 2026'));
  expect(award.textContent).toContain('University Level');
  expect(award.textContent).toContain('Computer Science Association, University of Sri Jayewardenepura');
  expect(award.textContent).toContain('Jul 4, 2026');
  expect(award.textContent).not.toContain('IEEE');
  const project = [...container.querySelectorAll('.small-project')].find((card) => card.textContent.includes('ShadowSense'));
  expect(project.textContent).toContain('Computer Science Association of the University of Sri Jayewardenepura');
  expect(project.textContent).not.toContain('IEEE');
});

test('preserves all credentials, PDFs, engineering stories, and valid local section links', () => {
  expect(container.querySelectorAll('.certificate-card')).toHaveLength(11);
  const newestCredential = container.querySelector('.certificate-card');
  expect(newestCredential.textContent).toContain('GitHub Copilot');
  expect(newestCredential.textContent).toContain('Nov 23, 2026');
  expect(newestCredential.querySelector('a[href="https://learn.microsoft.com/en-us/users/kandewidanalagethimiraniranjayakee-1770/credentials/7474a8fb5ea6cd44"]')).not.toBeNull();
  expect(newestCredential.querySelector('a[href$="/certificates/github-copilot.pdf"]')).not.toBeNull();
  expect(container.querySelectorAll('.selected-project .architecture')).toHaveLength(5);
  expect(container.querySelector('a[href="https://coursera.org/verify/56MSHOTEXYNR"]')).not.toBeNull();
  expect(container.querySelector('a[href$="ai-hackathon-2026-first-runner-up.pdf"]')).not.toBeNull();
  expect(container.querySelector('a[href$="ibm-continuous-integration-and-continuous-delivery.pdf"]')).not.toBeNull();
  const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
  container.querySelectorAll('a[href^="#"]').forEach((link) => expect(container.querySelector(link.getAttribute('href'))).not.toBeNull());
  container.querySelectorAll('a[target="_blank"]').forEach((link) => expect(link.rel).toContain('noopener'));
});

test('failed project images use a local fallback without retry loops or third-party placeholders', () => {
  const image = container.querySelector('.selected-project img');
  act(() => Simulate.error(image));
  expect(container.querySelector('.selected-project .project-image-fallback').textContent).toBe('NearU');
  expect(container.querySelector('.flagship-project img')).toBeNull();
  expect(container.innerHTML).not.toContain('placehold.co');
});

test('architecture steps update their explanation and progress without affecting other projects', () => {
  const diagram = container.querySelector('#case-study-1 .architecture');
  const steps = [...diagram.querySelectorAll('button')];
  expect(steps[0].getAttribute('aria-pressed')).toBe('true');
  act(() => steps[2].click());
  expect(steps[0].getAttribute('aria-pressed')).toBe('false');
  expect(steps[2].getAttribute('aria-pressed')).toBe('true');
  expect(diagram.querySelector('[role="status"]').textContent).toContain('nearby-driver searches');
  expect(diagram.querySelectorAll('[data-complete=true]')).toHaveLength(3);
  expect(container.querySelector('#case-study-8 .architecture button').getAttribute('aria-pressed')).toBe('true');
});

test('highlights the AWS leadership role with its dates and description', () => {
  const role = container.querySelector('.timeline-featured');
  expect(role.textContent).toContain('Associate Technical Lead');
  expect(role.textContent).toContain('Current role');
  expect(role.textContent).toContain('Oct 2026 – Present');
  expect(role.textContent).toContain('hands-on lab design');
});

test('reduced motion shows supporting content without depending on scroll animation', () => {
  act(() => root.unmount());
  window.matchMedia = vi.fn((query) => ({ matches: query.includes('reduced-motion') }));
  observers = [];
  root = createRoot(container);
  act(() => root.render(<App />));
  expect(container.querySelector('[data-reveal-pending]')).toBeNull();
  expect(container.querySelector('.hero-workbench').dataset.running).toBe('false');
  expect(container.querySelector('#achievements .opacity-0')).toBeNull();
  expect(container.querySelector('#contact .opacity-0')).toBeNull();
});

test('contact form handles a failed submission without clearing the message', async () => {
  const originalFetch = global.fetch;
  global.fetch = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ errors: [{ message: 'Please try again later.' }] }) });
  try {
    const input = container.querySelector('textarea');
    input.value = 'I would like to discuss an internship.';
    await act(async () => Simulate.submit(container.querySelector('#contact form')));
    expect(container.querySelector('#contact').textContent).toContain('Please try again later.');
    expect(container.querySelector('textarea').value).toBe('I would like to discuss an internship.');
    expect(container.querySelector('#contact button[type="submit"]').disabled).toBe(false);
  } finally { global.fetch = originalFetch; }
});

test('contact copy announces success and clears the confirmation after its timeout', async () => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  vi.useFakeTimers();
  try {
    await act(async () => container.querySelector('[aria-label="Copy email address"]').click());
    expect(writeText).toHaveBeenCalledWith(container.querySelector('#contact a[href^="mailto:"]').href.replace('mailto:', ''));
    expect(container.querySelector('.copy-feedback').textContent).toBe('Email address copied.');
    act(() => vi.advanceTimersByTime(2500));
    expect(container.querySelector('.copy-feedback').textContent).toBe('');
  } finally {
    vi.useRealTimers();
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else delete navigator.clipboard;
  }
});

test('contact copy explains how to recover when clipboard access fails', async () => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error('Clipboard denied')) } });
  try {
    await act(async () => container.querySelector('[aria-label="Copy phone number"]').click());
    const feedback = container.querySelector('.copy-feedback');
    expect(feedback.getAttribute('role')).toBe('status');
    expect(feedback.textContent).toBe('Could not copy. Select the phone number and copy it manually.');
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else delete navigator.clipboard;
  }
});

test('avoids duplicating card facts inside expanded case studies and frames portrait screenshots cleanly', () => {
  const storyBody = container.querySelector('#case-study-9 .case-study-body');
  const headings = [...storyBody.querySelectorAll('h4')].map((heading) => heading.textContent);
  expect(headings).toEqual(['Engineering approach', 'A key design choice', 'Review Member A’s implementation']);
  expect(storyBody.querySelector('.case-study-narrative')).not.toBeNull();
  expect(storyBody.querySelector('.architecture')).not.toBeNull();
  const shadowSense = [...container.querySelectorAll('.small-project')].find((card) => card.textContent.includes('ShadowSense'));
  expect(shadowSense.querySelector('.project-image-contain')).not.toBeNull();
});

test('lifts the scroll-to-top control above the footer and renders the X brand icon', () => {
  expect(container.querySelector('.nav-top-scrim')).not.toBeNull();
  Object.defineProperty(window, 'scrollY', { configurable: true, value: 600 });
  act(() => window.dispatchEvent(new Event('scroll')));
  const scrollTopButton = container.querySelector('.scroll-top');
  expect(scrollTopButton).not.toBeNull();
  expect(scrollTopButton.dataset.aboveFooter).toBe('true');
  const xLinks = [...container.querySelectorAll('a[aria-label="X"]')];
  expect(xLinks).toHaveLength(2);
  xLinks.forEach((link) => {
    expect(link.querySelector('svg path')?.getAttribute('d')).toContain('M18.244');
  });
});

test('hero workbench island toggles theme, brews coffee, runs inline terminal & tabs, and opens modal console via expand or Ctrl+K', () => {
  const themeBtn = container.querySelector('.island-theme-btn');
  const brewBtn = container.querySelector('.island-brew-btn');
  const expandBtn = container.querySelector('.island-expand-btn');
  expect(themeBtn).not.toBeNull();
  expect(brewBtn).not.toBeNull();
  expect(expandBtn).not.toBeNull();

  act(() => themeBtn.click());
  expect(document.documentElement.classList.contains('dark')).toBe(true);

  act(() => brewBtn.click());
  expect(localStorage.getItem('portfolio_coffee_count')).toBe('1');
  expect(container.querySelector('.island-toast-row').textContent).toContain('Brewed cup #1');

  const inlineProjectsChip = [...container.querySelectorAll('.wb-chip')].find((btn) => btn.textContent === 'projects');
  act(() => inlineProjectsChip.click());
  expect(container.querySelector('.wb-terminal-output').textContent).toContain('NearU');
  expect(container.querySelector('.wb-terminal-output').textContent).toContain('Windows Dynamic Island');

  act(() => container.querySelector('#wb-tab-trace').click());
  expect(container.querySelector('.wb-trace-svg')).not.toBeNull();
  expect(container.querySelector('.wb-probe-btn')).not.toBeNull();

  act(() => container.querySelector('#wb-tab-pulse').click());
  expect(container.querySelector('.wb-pulse-panel')).not.toBeNull();

  act(() => expandBtn.click());
  const dialog = container.querySelector('[role="dialog"]');
  expect(dialog).not.toBeNull();
  expect(dialog.textContent).toContain('thimira@edge');

  const projectsChip = [...dialog.querySelectorAll('.console-chip')].find((btn) => btn.textContent === 'projects');
  act(() => projectsChip.click());
  expect(dialog.textContent).toContain('NearU');
  expect(dialog.textContent).toContain('AyurFlow');

  act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(container.querySelector('[role="dialog"]')).toBeNull();

  act(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })));
  expect(container.querySelector('[role="dialog"]')).not.toBeNull();
});

test('renders browser chrome on web project previews and SVG architecture blueprints that track the active hop', () => {
  expect(container.querySelector('[data-project="1"] .browser-chrome').textContent).toContain('nearusab.me');
  expect(container.querySelector('[data-project="1"] .flagship-tag').textContent).toContain('FLAGSHIP');
  const diagram = container.querySelector('#case-study-1 .architecture');
  expect(diagram.querySelector('.blueprint-svg')).not.toBeNull();
  expect(diagram.querySelector('.architecture-hop').textContent).toBe('HOP 01 / 04');
  act(() => diagram.querySelectorAll('button')[2].click());
  expect(diagram.querySelector('.architecture-hop').textContent).toBe('HOP 03 / 04');
  expect(diagram.querySelector('.blueprint-packet-stream')).not.toBeNull();
});

test('renders the live edge backend band, visitor blueprint map, and launches AI prompts in the console', async () => {
  const band = container.querySelector('.edge-telemetry-band');
  expect(band).not.toBeNull();
  expect(band.querySelector('a[href="https://api.thimira.tech/docs"]')).not.toBeNull();
  expect(band.querySelector('.edge-map-svg')).not.toBeNull();
  expect(band.querySelector('.edge-ping-btn')).not.toBeNull();

  const promptChip = band.querySelector('.edge-prompt-chip');
  await act(async () => {
    promptChip.click();
  });
  const dialog = container.querySelector('[role="dialog"]');
  expect(dialog).not.toBeNull();
  expect(dialog.textContent).toContain('ask ');
});

test('contact form submits JSON with selected topic and honeypot to /api/contact and displays receipt', async () => {
  const originalFetch = global.fetch;
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      ok: true,
      id: 42,
      topic: 'Project Collaboration',
      receivedAt: '2026-12-22T00:00:00.000Z',
    }),
  });
  global.fetch = fetchMock;

  try {
    const collabTopic = [...container.querySelectorAll('.contact-topic-btn')].find(
      (btn) => btn.textContent === 'Project Collaboration'
    );
    expect(collabTopic).not.toBeNull();
    act(() => collabTopic.click());
    expect(collabTopic.getAttribute('aria-pressed')).toBe('true');

    container.querySelector('#contact-name').value = 'Jane Doe';
    container.querySelector('#contact-email').value = 'jane@example.com';
    container.querySelector('#contact-message').value = 'Let us collaborate on a cloud project.';

    await act(async () => Simulate.submit(container.querySelector('#contact form')));

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = fetchMock.mock.calls[0];
    expect(requestUrl).toBe('https://api.thimira.tech/api/contact');
    expect(requestInit.method).toBe('POST');
    expect(JSON.parse(requestInit.body)).toEqual({
      name: 'Jane Doe',
      email: 'jane@example.com',
      topic: 'Project Collaboration',
      message: 'Let us collaborate on a cloud project.',
      website: '',
    });
    expect(container.querySelector('#contact').textContent).toContain('Message Sent Successfully');
    expect(container.querySelector('.contact-receipt').textContent).toContain('Ref #42 · Project Collaboration');
  } finally {
    global.fetch = originalFetch;
  }
});

test('mergePublications prepends new live Medium RSS articles and deduplicates already curated posts', () => {
  const liveArticles = [
    {
      title: 'Building Zero-Dependency Cloudflare Workers with D1 and Workers AI',
      url: 'https://medium.com/@tnirajaya2001/building-zero-dependency-cloudflare-workers-abcdef123456?source=rss',
      publishedAt: 'Mon, 21 Dec 2026 10:00:00 GMT',
    },
    {
      // Matches curated article #1 by trailing Medium hex ID
      title: 'Beyond Coordinates (RSS Duplicate)',
      url: 'https://medium.com/@tnirajaya2001/beyond-coordinates-606b1b536377?source=rss',
      publishedAt: 'Tue, 23 Jun 2026 09:00:00 GMT',
    },
  ];

  const merged = mergePublications(portfolioData.publications, liveArticles);
  expect(merged).toHaveLength(portfolioData.publications.length + 1);
  expect(merged[0].title).toBe('Building Zero-Dependency Cloudflare Workers with D1 and Workers AI');
  expect(merged[0].date).toBe('Dec 21, 2026');
  expect(merged[0].isLiveRss).toBe(true);

  const rssContainer = document.createElement('div');
  const rssRoot = createRoot(rssContainer);
  try {
    act(() =>
      rssRoot.render(
        <AchievementsAwards
          data={portfolioData.achievements}
          publications={portfolioData.publications}
          liveArticles={liveArticles}
        />
      )
    );
    expect(rssContainer.querySelector('.publication-sync-badge')?.textContent).toBe('RSS synced');
    expect(rssContainer.querySelectorAll('.publication-live-badge')).toHaveLength(1);
    expect(rssContainer.querySelectorAll('.publication-row')).toHaveLength(portfolioData.publications.length + 1);
  } finally {
    act(() => rssRoot.unmount());
  }
});
