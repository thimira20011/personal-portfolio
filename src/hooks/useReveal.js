import { useEffect, useRef } from 'react';

let sharedObserver = null;
const observedCallbacks = new Map();
let sharedMedia = null;
const motionListeners = new Set();

function getReducedMotionMedia() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  if (!sharedMedia) {
    sharedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
    const notify = () => {
      motionListeners.forEach((cb) => cb(Boolean(sharedMedia?.matches)));
    };
    sharedMedia.addEventListener?.('change', notify);
  }
  return sharedMedia;
}

function getSharedObserver() {
  if (typeof window === 'undefined' || !window.IntersectionObserver) return null;
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const cb = observedCallbacks.get(entry.target);
          if (cb) {
            observedCallbacks.delete(entry.target);
            sharedObserver?.unobserve(entry.target);
            cb();
          }
        });
      },
      { threshold: 0, rootMargin: '0px 0px 80px 0px' }
    );
  }
  return sharedObserver;
}

export function __resetRevealSharedStateForTests() {
  sharedObserver?.disconnect();
  sharedObserver = null;
  observedCallbacks.clear();
  sharedMedia = null;
  motionListeners.clear();
}

export default function useReveal(delay = 0) {
  const ref = useRef(null);

  useEffect(() => {
    const element = ref.current;
    const media = getReducedMotionMedia();
    if (!element?.animate || media?.matches || !window.IntersectionObserver) return undefined;

    // Avoid hiding content already in the visible viewport.
    const rect = element.getBoundingClientRect();
    if (rect.top < window.innerHeight) return undefined;

    let animation;
    const imageAnimations = [];
    let revealed = false;
    const previousWillChange = element.style.willChange;

    const clear = () => {
      element.removeAttribute('data-reveal-pending');
      element.style.willChange = previousWillChange;
    };

    const runReveal = () => {
      if (revealed) return;
      revealed = true;
      element.style.willChange = 'opacity, transform';
      const image = element.querySelector('.project-preview-frame');
      const imageAnimation = image?.animate(
        [
          { opacity: 0.25, transform: 'translateY(14px) scale(.985)' },
          { opacity: 1, transform: 'translateY(0) scale(1)' },
        ],
        { duration: 650, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }
      );
      if (imageAnimation) imageAnimations.push(imageAnimation);
      animation = element.animate(
        [
          { opacity: 0, transform: 'translateY(20px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        {
          duration: 560,
          delay: Math.min(delay, 80),
          easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
          fill: 'backwards',
        }
      );
      element.removeAttribute('data-reveal-pending');
      if (animation) {
        animation.onfinish = clear;
      }
    };

    const stop = () => {
      revealed = true;
      observedCallbacks.delete(element);
      sharedObserver?.unobserve(element);
      animation?.cancel();
      imageAnimations.forEach((item) => item.cancel());
      clear();
    };

    const onMotionChange = (isReduced) => {
      if (isReduced) stop();
    };

    const observer = getSharedObserver();
    if (!observer) return undefined;

    element.setAttribute('data-reveal-pending', '');
    observedCallbacks.set(element, runReveal);
    observer.observe(element);
    element.addEventListener('focusin', stop);
    motionListeners.add(onMotionChange);

    return () => {
      stop();
      element.removeEventListener('focusin', stop);
      motionListeners.delete(onMotionChange);
    };
  }, [delay]);

  return ref;
}
