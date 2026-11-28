'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';

export function ServicesMarquee() {
  const [paused, setPaused] = useState(false);
  return <div className="studio-marquee" data-paused={paused}>
    <span className="sr-only">SEO, web design, paid media, content, and analytics</span>
    <div aria-hidden="true">{[0, 1, 2, 3].map((index) => <span key={index}>SEO <b>✦</b> Web Design <b>✦</b> Paid Media <b>✦</b> Content <b>✦</b> Analytics <b>✦</b></span>)}</div>
    <button type="button" className="studio-marquee-control" aria-label={paused ? 'Play services marquee' : 'Pause services marquee'} onClick={() => setPaused(!paused)}>
      {paused ? 'Play' : 'Pause'}
    </button>
  </div>;
}

// Keep content visible before hydration. Animation is an enhancement.
export default function HomeMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLSpanElement>(null);
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('access_token=')) router.replace('/auth/callback' + hash);
    const container = root.current;
    if (!container) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    let scrollY = window.scrollY;
    let direction = 'down';
    const updateDirection = () => {
      const nextY = window.scrollY;
      if (nextY !== scrollY) direction = nextY > scrollY ? 'down' : 'up';
      scrollY = nextY;
    };
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting || motion.matches) entry.target.removeAttribute('data-entered');
        else if (!entry.target.hasAttribute('data-entered')) entry.target.setAttribute('data-entered', direction);
      }
    }, { rootMargin: '-24px 0px -36px' });
    container.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));

    let magnet: HTMLElement | null = null;
    let frame = 0;
    const clear = () => {
      magnet?.style.removeProperty('--magnet-x');
      magnet?.style.removeProperty('--magnet-y');
      cursor.current?.removeAttribute('data-visible');
      container.style.removeProperty('--hero-x');
      container.style.removeProperty('--hero-y');
      container.style.removeProperty('--hero-tilt-x');
      container.style.removeProperty('--hero-tilt-y');
    };
    const move = (event: PointerEvent) => {
      if (motion.matches || !pointer.matches || event.pointerType !== 'mouse') return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const target = event.target instanceof Element ? event.target : null;
        const hovered = target?.closest<HTMLElement>('a, button, summary');
        const next = hovered?.matches('[data-magnetic]') ? hovered : null;
        if (next !== magnet) {
          magnet?.style.removeProperty('--magnet-x');
          magnet?.style.removeProperty('--magnet-y');
          magnet = next;
        }
        if (magnet) {
          const rect = magnet.getBoundingClientRect();
          magnet.style.setProperty('--magnet-x', `${(event.clientX - rect.left - rect.width / 2) * .12}px`);
          magnet.style.setProperty('--magnet-y', `${(event.clientY - rect.top - rect.height / 2) * .19}px`);
        }
        cursor.current?.setAttribute('data-visible', '');
        cursor.current?.toggleAttribute('data-interactive', Boolean(hovered));
        cursor.current?.style.setProperty('transform', `translate3d(${event.clientX}px, ${event.clientY}px, 0)`);
        const hero = target?.closest('.studio-hero');
        const x = hero ? event.clientX / window.innerWidth - .5 : 0;
        const y = hero ? event.clientY / window.innerHeight - .5 : 0;
        container.style.setProperty('--hero-x', `${x * 16}px`);
        container.style.setProperty('--hero-y', `${y * 12}px`);
        container.style.setProperty('--hero-tilt-x', `${y * -12}deg`);
        container.style.setProperty('--hero-tilt-y', `${x * 16}deg`);
      });
    };
    container.addEventListener('pointermove', move);
    container.addEventListener('pointerleave', clear);
    window.addEventListener('scroll', updateDirection, { passive: true });
    motion.addEventListener('change', clear);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      container.removeEventListener('pointermove', move);
      container.removeEventListener('pointerleave', clear);
      window.removeEventListener('scroll', updateDirection);
      motion.removeEventListener('change', clear);
    };
  }, [router]);

  return <div className="studio-home" ref={root}>{children}<span ref={cursor} className="studio-cursor" aria-hidden="true" /></div>;
}
