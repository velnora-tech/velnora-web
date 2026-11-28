'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle({ className = '' }: { className?: string }) {
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsLight(root.classList.contains('light-theme'));
    const onThemeChange = (event: Event) => {
      const mode = (event as CustomEvent<string>).detail;
      if (mode === 'light' || mode === 'daylight') applyLighting(true);
      if (mode === 'dark' || mode === 'midnight') applyLighting(false);
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('velnora_theme_changed', onThemeChange);
    return () => {
      observer.disconnect();
      window.removeEventListener('velnora_theme_changed', onThemeChange);
    };
  }, []);

  const label = isLight ? 'Switch to dark mode' : 'Switch to light mode';
  return (
    <button type="button" className={`velnora-theme-toggle ${className}`} title={label} aria-label={label}
      onClick={(event) => {
        const root = document.documentElement;
        if (root.hasAttribute('data-theme-reveal')) return;
        const next = !root.classList.contains('light-theme');
        const update = () => {
          applyLighting(next);
          setIsLight(next);
          window.dispatchEvent(new CustomEvent('velnora_theme_changed', { detail: next ? 'light' : 'dark' }));
        };
        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          const bounds = event.currentTarget.getBoundingClientRect();
          const x = bounds.left + bounds.width / 2;
          const y = bounds.top + bounds.height / 2;
          const radius = Math.ceil(Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y),
          ));
          const stages = [[0, 0], [.27, .24], [.74, .14], [1.15, 0]] as const;
          stages.forEach(([scale, wobble], index) => {
            const points = Array.from({ length: 48 }, (_, point) => {
              const angle = point * Math.PI / 24;
              const edge = 1 + wobble * Math.sin(5 * angle + index * 1.8);
              const distance = radius * scale * edge;
              return `${(x + Math.cos(angle) * distance).toFixed(2)}px ${(y + Math.sin(angle) * distance).toFixed(2)}px`;
            });
            root.style.setProperty(`--theme-wave-${index}`, `polygon(${points.join(',')})`);
          });
          root.setAttribute('data-theme-reveal', '');
          const cleanup = () => {
            root.removeAttribute('data-theme-reveal');
            stages.forEach((_, index) => root.style.removeProperty(`--theme-wave-${index}`));
          };
          void document.startViewTransition(update).finished.then(cleanup, cleanup);
        } else {
          update();
        }
      }}>
      {isLight ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
    </button>
  );
}

function applyLighting(light: boolean) {
  for (const root of [document.documentElement, document.body]) {
    root.classList.toggle('light-theme', light);
    root.classList.toggle('light', light);
    root.classList.toggle('dark', !light);
  }
  try {
    localStorage.setItem('velnora_theme', light ? 'light' : 'dark');
  } catch {
    // The current page can still switch modes when storage is unavailable.
  }
}
