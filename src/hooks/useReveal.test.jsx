import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import useReveal, { __resetRevealSharedStateForTests } from './useReveal';

function Content({ label = 'Explore experience' }) {
  const ref = useReveal(60);
  return <div ref={ref}><a href="#experience">{label}</a></div>;
}

let container;
let root;
let animate;
let cancel;
let intersect;
let motion;
let onMotionChange;
let bounds;
const originalAnimate = Element.prototype.animate;

beforeEach(() => {
  __resetRevealSharedStateForTests();
  cancel = vi.fn();
  animate = vi.fn(() => ({ cancel }));
  Element.prototype.animate = animate;
  motion = {
    matches: false,
    addEventListener: vi.fn((event, callback) => { onMotionChange = callback; }),
    removeEventListener: vi.fn(),
  };
  window.matchMedia = vi.fn(() => motion);
  bounds = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ top: 1000 });
  window.IntersectionObserver = vi.fn(function Observer(callback) {
    intersect = callback;
    this.observe = vi.fn();
    this.unobserve = vi.fn();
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
  bounds.mockRestore();
  __resetRevealSharedStateForTests();
  if (originalAnimate) Element.prototype.animate = originalAnimate;
  else delete Element.prototype.animate;
});

test('prepares offscreen content before entry, reveals once, and cancels on focus', () => {
  act(() => root.render(<Content />));
  const element = container.firstChild;
  expect(element.hasAttribute('data-reveal-pending')).toBe(true);
  intersect([{ target: element, isIntersecting: false }]);
  expect(animate).not.toHaveBeenCalled();
  intersect([{ target: element, isIntersecting: true }]);
  intersect([{ target: element, isIntersecting: true }]);
  expect(animate).toHaveBeenCalledTimes(1);
  expect(element.hasAttribute('data-reveal-pending')).toBe(false);
  expect(window.IntersectionObserver.mock.instances[0].unobserve).toHaveBeenCalledWith(element);
  act(() => element.firstChild.focus());
  expect(cancel).toHaveBeenCalled();
  expect(element.style.willChange).toBe('');
});

test('shares a single IntersectionObserver across multiple revealed components', () => {
  act(() => root.render(<><Content label="First" /><Content label="Second" /></>));
  expect(window.IntersectionObserver).toHaveBeenCalledTimes(1);
  expect(window.IntersectionObserver.mock.instances[0].observe).toHaveBeenCalledTimes(2);
});

test('does not hide or replay content already in the viewport', () => {
  bounds.mockReturnValue({ top: 200 });
  act(() => root.render(<Content />));
  expect(container.firstChild.hasAttribute('data-reveal-pending')).toBe(false);
  expect(window.IntersectionObserver).not.toHaveBeenCalled();
  expect(animate).not.toHaveBeenCalled();
});

test('releases its temporary compositor hint after the reveal finishes', () => {
  act(() => root.render(<Content />));
  const element = container.firstChild;
  intersect([{ target: element, isIntersecting: true }]);
  expect(element.style.willChange).toBe('opacity, transform');
  animate.mock.results[0].value.onfinish();
  expect(element.style.willChange).toBe('');
});

test('skips observers and motion when reduced motion is enabled', () => {
  motion.matches = true;
  act(() => root.render(<Content />));
  expect(window.IntersectionObserver).not.toHaveBeenCalled();
  expect(animate).not.toHaveBeenCalled();
  expect(container.textContent).toBe('Explore experience');
});

test('cancels a running reveal when the visitor enables reduced motion', () => {
  act(() => root.render(<Content />));
  const element = container.firstChild;
  intersect([{ target: element, isIntersecting: true }]);
  motion.matches = true;
  onMotionChange();
  expect(cancel).toHaveBeenCalled();
  expect(element.hasAttribute('data-reveal-pending')).toBe(false);
});
