import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import HeroWorkbench from './HeroWorkbench';
import portfolioData from '../data/portfolio';

let container;
let root;
let intersect;
let motionChanged;
let preference;
let hidden;
const originalFetch = global.fetch;

beforeEach(() => {
  hidden = false;
  global.fetch = vi.fn().mockRejectedValue(new Error('offline in test'));
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  preference = {
    matches: false,
    addEventListener: vi.fn((type, listener) => {
      motionChanged = listener;
    }),
    removeEventListener: vi.fn(),
  };
  window.matchMedia = vi.fn((query) =>
    query.includes('reduced-motion')
      ? preference
      : { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }
  );
  window.IntersectionObserver = vi.fn(function Observer(callback) {
    intersect = callback;
    this.observe = vi.fn();
    this.disconnect = vi.fn();
  });
  global.IS_REACT_ACT_ENVIRONMENT = true;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  global.fetch = originalFetch;
  vi.restoreAllMocks();
});

test('follows the shared pause state cleanly', () => {
  act(() => root.render(<HeroWorkbench data={portfolioData} />));
  const workbench = container.firstChild;
  expect(workbench.dataset.running).toBe('true');
  act(() => root.render(<HeroWorkbench data={portfolioData} paused />));
  expect(workbench.dataset.running).toBe('false');
  act(() => root.render(<HeroWorkbench data={portfolioData} paused={false} />));
  expect(workbench.dataset.running).toBe('true');
});

test('pauses outside the viewport and in a hidden tab while preserving a manual pause', () => {
  act(() => root.render(<HeroWorkbench data={portfolioData} />));
  const workbench = container.firstChild;
  act(() => intersect([{ isIntersecting: false }]));
  expect(workbench.dataset.running).toBe('false');
  act(() => intersect([{ isIntersecting: true }]));
  expect(workbench.dataset.running).toBe('true');
  hidden = true;
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(workbench.dataset.running).toBe('false');
  hidden = false;
  act(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(workbench.dataset.running).toBe('true');
  act(() => root.render(<HeroWorkbench data={portfolioData} paused />));
  act(() => intersect([{ isIntersecting: false }]));
  act(() => intersect([{ isIntersecting: true }]));
  expect(workbench.dataset.running).toBe('false');
});

test('honors reduced motion on load and when the system preference changes', () => {
  preference.matches = true;
  act(() => root.render(<HeroWorkbench data={portfolioData} />));
  expect(container.firstChild.dataset.running).toBe('false');
  preference.matches = false;
  act(() => motionChanged());
  expect(container.firstChild.dataset.running).toBe('true');
  preference.matches = true;
  act(() => motionChanged());
  expect(container.firstChild.dataset.running).toBe('false');
});

test('releases its observer and preference subscription on unmount', () => {
  act(() => root.render(<HeroWorkbench data={portfolioData} />));
  const observer = window.IntersectionObserver.mock.instances[0];
  act(() => root.unmount());
  expect(observer.disconnect).toHaveBeenCalled();
  expect(preference.removeEventListener).toHaveBeenCalledWith('change', motionChanged);
  root = createRoot(container);
});

test('supports arrow-key tab navigation and shows truthful offline status labels', () => {
  act(() => root.render(<HeroWorkbench data={portfolioData} />));
  const terminalTab = container.querySelector('#wb-tab-terminal');
  const traceTab = container.querySelector('#wb-tab-trace');
  const pulseTab = container.querySelector('#wb-tab-pulse');

  expect(terminalTab.tabIndex).toBe(0);
  expect(traceTab.tabIndex).toBe(-1);

  act(() => {
    terminalTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  });
  expect(traceTab.getAttribute('aria-selected')).toBe('true');
  expect(traceTab.tabIndex).toBe(0);
  expect(container.querySelector('.wb-node-accent').textContent).toBe('READY');

  act(() => {
    traceTab.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  });
  expect(pulseTab.getAttribute('aria-selected')).toBe('true');
  expect(container.querySelector('.wb-rss-pill').textContent).toBe('CURATED');
  expect(container.querySelector('.wb-rss-pill').dataset.synced).toBe('false');
});

test('Edge Trace tab inspects interactive SVG nodes and fires live health probes', async () => {
  const onHealthUpdate = vi.fn();
  global.fetch = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => ({
      ok: true,
      edge: { colo: 'CMB' },
      database: { ok: true, latencyMs: 19 },
      desk: { coffeeCount: 3 },
      demo: { ok: true, status: 200, latencyMs: 310, url: 'https://nearusab.me' },
    }),
  });

  act(() => root.render(<HeroWorkbench data={portfolioData} onHealthUpdate={onHealthUpdate} />));
  act(() => container.querySelector('#wb-tab-trace').click());
  expect(container.querySelector('.wb-trace-svg')).not.toBeNull();

  const aiNode = container.querySelector('[aria-label="Inspect Cloudflare Workers AI node"]');
  act(() => aiNode.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  expect(container.querySelector('.wb-inspector-card').textContent).toContain('Workers AI · LLaMA 3.3 70B');

  await act(async () => {
    container.querySelector('.wb-probe-btn').click();
  });

  expect(global.fetch).toHaveBeenCalledWith(
    'https://api.thimira.tech/api/health',
    expect.objectContaining({ method: 'GET' })
  );
  expect(onHealthUpdate).toHaveBeenCalledTimes(1);
  expect(container.querySelector('.wb-spark-bars')?.children.length).toBe(1);
  expect(container.querySelector('.island-toast-row').textContent).toContain('200 OK');
});
