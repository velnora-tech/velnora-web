'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Compass, X } from 'lucide-react';
const links = [
  { label: 'Home', anchor: 'home' },
  { label: 'Services', anchor: 'services' },
  { label: 'Process', anchor: 'process' },
  { label: 'Website audit', anchor: 'audit' },
  { label: 'Insights', anchor: 'insights' },
  { label: 'Team', anchor: 'team' },
  { label: 'FAQ', anchor: 'faq' },
  { label: 'Contact', anchor: 'contact' },
];

export default function ServiceShortcut() {
  const [open, setOpen] = useState(false);
  const [availableLinks, setAvailableLinks] = useState(links);
  const [current, setCurrent] = useState<string>();
  const root = useRef<HTMLDivElement>(null);
  const wheel = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const spin = useRef<Animation | null>(null);

  function close() {
    spin.current?.cancel();
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && root.current?.contains(document.activeElement)) {
        close();
      }
    };
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        spin.current?.cancel();
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', outside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open]);

  function navigate(event: MouseEvent<HTMLAnchorElement>, anchor: string) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(anchor);
    if (!target) return;
    event.preventDefault();
    if (spin.current) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const goToSection = () => {
      setOpen(false);
      const oldURL = window.location.href;
      if (window.location.hash !== `#${anchor}`) window.history.pushState(null, '', `#${anchor}`);
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth' });
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: window.location.href }));
    };
    if (reduceMotion || !wheel.current?.animate) {
      goToSection();
      return;
    }
    const direction = target.getBoundingClientRect().top < window.innerHeight * .28 ? -1 : 1;
    const animation = wheel.current.animate([
      { transform: 'rotate(0deg) scale(1)', opacity: 1 },
      { transform: `rotate(${direction * 74}deg) scale(.87)`, opacity: 0 },
    ], { duration: 320, easing: 'cubic-bezier(.35, 0, .25, 1)' });
    spin.current = animation;
    void animation.finished.then(goToSection, () => {}).finally(() => { spin.current = null; });
  }

  return (
    <div className="studio-service-shortcut" ref={root}>
      <button className="studio-shortcut-trigger" type="button" ref={trigger} aria-expanded={open} hidden={open}
        aria-controls="studio-service-shortcuts" onClick={() => {
          const present = links.filter(({ anchor }) => document.getElementById(anchor));
          setAvailableLinks(present);
          setCurrent(present.findLast(({ anchor }) => {
            const top = document.getElementById(anchor)?.getBoundingClientRect().top;
            return top !== undefined && top <= window.innerHeight * .28;
          })?.anchor);
          setOpen(true);
        }}>
        <span className="studio-shortcut-icon" aria-hidden="true"><Compass size={16} /></span>
        <span>Explore page</span>
      </button>
      <nav className="studio-shortcut-panel" ref={wheel} id="studio-service-shortcuts" aria-label="Homepage sections" data-lenis-prevent hidden={!open}>
        {availableLinks.map(({ label, anchor }, index) => {
          const angle = (index / availableLinks.length) * 2 * Math.PI - Math.PI / 2;
          return <a key={anchor} ref={index === 0 ? firstLink : undefined} aria-current={current === anchor ? 'location' : undefined}
            style={{ left: `${50 + 35 * Math.cos(angle)}%`, top: `${50 + 35 * Math.sin(angle)}%` }}
            href={`#${anchor}`} onClick={(event) => navigate(event, anchor)}>{label}</a>;
        })}
        <button type="button" className="studio-shortcut-close" aria-label="Close section menu" onClick={close}><X size={20} aria-hidden="true" /></button>
      </nav>
    </div>
  );
}
