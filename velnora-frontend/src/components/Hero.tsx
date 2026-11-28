'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Pause, Play } from 'lucide-react';
import Image from 'next/image';

const showcases = {
  create: { label: 'Create', image: '/velnora-studio-create.webp', title: 'Build or refresh your brand', description: 'Identity, websites, and creative production.' },
  market: { label: 'Market', image: '/velnora-studio-market.webp', title: 'Reach the right audience', description: 'Campaigns, content, search, and paid media.' },
  grow: { label: 'Grow', image: '/velnora-studio-grow.webp', title: 'Turn interest into leads', description: 'Growth strategy, conversion, and measurement.' },
} as const;

type Showcase = keyof typeof showcases;
const showcaseOptions = Object.keys(showcases) as Showcase[];
const showcaseInterval = 5_000;
const minimumHeroVisibility = 0.4;

export default function Hero() {
  const hero = useRef<HTMLElement>(null);
  const [activeShowcase, setActiveShowcase] = useState<Showcase>('create');
  const [autoplay, setAutoplay] = useState(false);
  const [heroInView, setHeroInView] = useState(false);
  const [pageVisible, setPageVisible] = useState(false);
  const [serviceLinkFocused, setServiceLinkFocused] = useState(false);
  const showcase = showcases[activeShowcase];

  useEffect(() => {
    const section = hero.current;
    if (!section) return;

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setAutoplay(!motionPreference.matches);
    const updateVisibility = () => setPageVisible(document.visibilityState === 'visible');
    const observer = new IntersectionObserver(([entry]) => {
      setHeroInView(entry.intersectionRatio >= minimumHeroVisibility);
    }, { threshold: minimumHeroVisibility });

    updateMotion();
    updateVisibility();
    observer.observe(section);
    document.addEventListener('visibilitychange', updateVisibility);
    motionPreference.addEventListener('change', updateMotion);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', updateVisibility);
      motionPreference.removeEventListener('change', updateMotion);
    };
  }, []);

  useEffect(() => {
    if (!autoplay || !heroInView || !pageVisible || serviceLinkFocused) return;

    const timer = window.setTimeout(() => {
      const next = (showcaseOptions.indexOf(activeShowcase) + 1) % showcaseOptions.length;
      setActiveShowcase(showcaseOptions[next]);
    }, showcaseInterval);

    return () => window.clearTimeout(timer);
  }, [activeShowcase, autoplay, heroInView, pageVisible, serviceLinkFocused]);

  return (
    <section ref={hero} id="hero" className="agency-hero" data-scene={activeShowcase} aria-labelledby="hero-title">
      <div id="home" className="agency-anchor" />
      <div className="agency-container agency-hero-grid">
        <div className="agency-hero-copy">
          <h1 id="hero-title">
            {showcaseOptions.map((id, index) => (
              <span key={id} data-active={activeShowcase === id}>{showcases[id].label}.{index < showcaseOptions.length - 1 ? ' ' : ''}</span>
            ))}
          </h1>
          <p className="agency-hero-description">We design brands and websites, run campaigns, and measure what brings in customers.</p>
          <div className="agency-actions">
            <a href="#contact" className="agency-button">Let&apos;s work together <ArrowUpRight size={19} aria-hidden="true" /></a>
            <a href="#work" className="agency-button agency-button-outline">Explore our work <ArrowDownRight size={18} aria-hidden="true" /></a>
          </div>
        </div>

        <div className="agency-hero-showcase">
          <div className="agency-hero-frame">
            <div className="agency-hero-art" aria-hidden="true">
              {showcaseOptions.map((id) => (
                <Image key={id} src={showcases[id].image} alt="" fill
                  loading={id === 'create' ? 'eager' : 'lazy'} sizes="(max-width: 740px) 90vw, 45vw"
                  data-active={activeShowcase === id} />
              ))}
            </div>
            <div className="agency-showcase-caption">
              <div id="hero-showcase" aria-live={autoplay ? 'off' : 'polite'} aria-atomic="true">
                <h2>{showcase.title}</h2>
                <p>{showcase.description}</p>
              </div>
              <a className="agency-showcase-link" href={`#services-${activeShowcase}`} aria-label={`Explore ${showcase.label} services`}
                onFocus={() => setServiceLinkFocused(true)} onBlur={() => setServiceLinkFocused(false)}>
                <ArrowUpRight size={20} aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="agency-showcase-controls">
            <div className="agency-showcase-tabs" role="group" aria-label="Explore VELNORA capabilities">
              {showcaseOptions.map((id) => (
                  <button key={id} type="button" aria-pressed={activeShowcase === id} aria-controls="hero-showcase" onClick={() => setActiveShowcase(id)}>
                    {showcases[id].label}
                  </button>
              ))}
            </div>
            <button type="button" className="agency-showcase-playback" aria-label={autoplay ? 'Pause hero rotation' : 'Play hero rotation'} onClick={() => setAutoplay((playing) => !playing)}>
              {autoplay ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
