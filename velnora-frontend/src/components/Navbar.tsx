'use client';

import { useEffect, useRef, useState } from 'react';
import { Menu, UserRound, X } from 'lucide-react';
import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

const links = [
  ['Work', 'work'],
  ['About', 'about'],
  ['Services', 'services'],
  ['Process', 'process'],
  ['Insights', 'blog'],
  ['FAQ', 'faq'],
];

export default function Navbar() {
  const [active, setActive] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const updateActive = () => {
      const marker = window.innerHeight * 0.3;
      const sections = document.querySelectorAll<HTMLElement>('#portfolio, #about, #services, #process, #blog, #faq, #contact');
      let visible = '';
      for (const section of sections) {
        if (section.getBoundingClientRect().top <= marker) visible = section.id;
      }
      setActive(visible === 'portfolio' ? 'work' : visible);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive);
    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        menuButton.current?.focus();
      }
    };
    const closeOnOutsidePress = (event: PointerEvent) => {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setMobileOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 1080px)');
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    window.addEventListener('pointerdown', closeOnOutsidePress);
    desktop.addEventListener('change', closeOnDesktop);
    return () => {
      window.removeEventListener('keydown', closeOnEscape);
      window.removeEventListener('pointerdown', closeOnOutsidePress);
      desktop.removeEventListener('change', closeOnDesktop);
    };
  }, [mobileOpen]);

  const openStudio = () => {
    setMobileOpen(false);
    window.dispatchEvent(new CustomEvent('velnora_open_studio_hub'));
  };

  return (
    <header ref={header} className="agency-header">
      <nav className="agency-container agency-nav" aria-label="Primary navigation">
        <a className="agency-brand" href="#home" aria-label="VELNORA home" onClick={() => setMobileOpen(false)}>
          <svg className="agency-navbar-lockup" viewBox="294 139 1600 390" aria-hidden="true" focusable="false">
            <defs>
              {/* Isolate the two foreground colors in the supplied logo and drop the dark backdrop. */}
              <filter id="agency-navbar-logo-colors" colorInterpolationFilters="sRGB">
                <feColorMatrix in="SourceGraphic" type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  3.2 0 0 0 -.22" result="wordmarkMask" />
                <feFlood floodColor="currentColor" result="wordmarkColor" />
                <feComposite in="wordmarkColor" in2="wordmarkMask" operator="in" result="wordmark" />
                <feColorMatrix in="SourceGraphic" type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -2.25 2.25 0 0 -.22" result="orbitMask" />
                <feFlood className="agency-navbar-lockup-accent" result="orbitColor" />
                <feComposite in="orbitColor" in2="orbitMask" operator="in" result="orbit" />
                <feMerge><feMergeNode in="wordmark" /><feMergeNode in="orbit" /></feMerge>
              </filter>
            </defs>
            <image href="/velnora-brand-lockup.png" width="2172" height="724" filter="url(#agency-navbar-logo-colors)" />
          </svg>
        </a>

        <div className="agency-desktop-links">
          {links.map(([label, id]) => (
            <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined}>{label}</a>
          ))}
        </div>

        <div className="agency-nav-actions">
          <ThemeToggle className="agency-theme-toggle" />
          <Link className="agency-login" href="/login"><UserRound size={16} aria-hidden="true" /> Client login</Link>
          <a className="agency-button" href="#contact" onClick={() => setMobileOpen(false)}>Let&apos;s talk</a>
          <button ref={menuButton} type="button" className="agency-menu-button" onClick={() => setMobileOpen((open) => !open)} aria-label={mobileOpen ? 'Close menu' : 'Open menu'} aria-expanded={mobileOpen} aria-controls="agency-mobile-menu">
            {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <nav id="agency-mobile-menu" className="agency-mobile-menu" aria-label="Mobile navigation" hidden={!mobileOpen}>
        <div className="agency-mobile-links">
          {links.map(([label, id]) => (
            <a key={id} href={'#' + id} aria-current={active === id ? 'location' : undefined} onClick={() => setMobileOpen(false)}>{label}</a>
          ))}
        </div>
        <button className="agency-studio-link" type="button" onClick={openStudio}>Studio command center</button>
        <div className="agency-mobile-actions">
          <Link className="agency-button agency-button-outline" href="/login" onClick={() => setMobileOpen(false)}><UserRound size={16} aria-hidden="true" /> Client login</Link>
          <a className="agency-button" href="#contact" onClick={() => setMobileOpen(false)}>Let&apos;s talk</a>
        </div>
      </nav>
    </header>
  );
}
