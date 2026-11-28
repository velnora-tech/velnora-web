'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';

const navigation = [['services', 'Services'], ['process', 'Process'], ['insights', 'Insights'], ['team', 'Team'], ['faq', 'FAQ']] as const;

export default function HomeHeader({ homePath = '' }: { homePath?: string }) {
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>();
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const sections = homePath ? [] : navigation.map(([id]) => document.getElementById(id));
    let frame = 0;
    let last = Math.max(0, window.scrollY);
    const change = () => {
      const y = Math.max(0, window.scrollY);
      if (y < 100 || Math.abs(y - last) > 8) {
        setHidden(y > 100 && y > last);
        last = y;
      }
      if (!homePath && !frame) frame = requestAnimationFrame(() => {
        frame = 0;
        const line = window.innerHeight * .32;
        setActiveSection(sections.find((section) => {
          const bounds = section?.getBoundingClientRect();
          return bounds && bounds.top <= line && bounds.bottom > line;
        })?.id);
      });
    };
    change();
    window.addEventListener('scroll', change, { passive: true });
    window.addEventListener('resize', change);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', change);
      window.removeEventListener('resize', change);
    };
  }, [homePath]);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); menu.current?.focus(); }
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="studio-header" data-hidden={hidden && !open}>
      <div className="studio-container studio-navigation">
        <a href={homePath + '#home'} aria-label="VELNORA home" className="studio-logo">
          <svg viewBox="294 139 1600 390" aria-hidden="true" focusable="false">
            <defs>
              <filter id="studio-logo-colors" colorInterpolationFilters="sRGB">
                <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -.22" result="wordmarkMask" />
                <feFlood floodColor="currentColor" result="wordmarkColor" />
                <feComposite in="wordmarkColor" in2="wordmarkMask" operator="in" result="wordmark" />
                <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.25 2.25 0 0 -.22" result="orbitMask" />
                <feFlood className="studio-logo-accent" result="orbitColor" />
                <feComposite in="orbitColor" in2="orbitMask" operator="in" result="orbit" />
                <feMerge><feMergeNode in="wordmark" /><feMergeNode in="orbit" /></feMerge>
              </filter>
            </defs>
            <image href="/velnora-navbar.webp" width="2172" height="724" filter="url(#studio-logo-colors)" />
          </svg>
        </a>
        <nav aria-label="Primary" className="studio-desktop-nav">{navigation.map(([id, text]) => <a key={id} href={homePath + '#' + id} aria-current={activeSection === id ? 'location' : undefined}>{text}</a>)}</nav>
        <div className="studio-header-actions">
          <Link href="/login" className="studio-login">Client login</Link>
          <ThemeToggle className="studio-theme-toggle" />
          <a className="studio-button studio-header-book" href="#contact" data-magnetic>Book a call <ArrowUpRight size={17} aria-hidden="true" /></a>
          <button ref={menu} type="button" className="studio-menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="studio-mobile-nav" onClick={() => setOpen(!open)}>
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>
      <nav id="studio-mobile-nav" aria-label="Mobile" className="studio-mobile-nav" hidden={!open}>
        {navigation.map(([id, text]) => <a key={id} href={homePath + '#' + id} aria-current={activeSection === id ? 'location' : undefined} onClick={() => setOpen(false)}>{text}</a>)}
        <Link href="/login" onClick={() => setOpen(false)}>Client login</Link>
        <a className="studio-mobile-book" href="#contact" onClick={() => setOpen(false)}>Book a call</a>
      </nav>
    </header>
  );
}
