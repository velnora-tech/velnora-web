'use client';

import { useState } from 'react';
import Image from 'next/image';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, ChartNoAxesColumn, Layers3, Megaphone } from 'lucide-react';
import { ServicesMarquee } from './HomeMotion';
import { departmentLinks } from './serviceLinks';

const scenes = [
  { action: 'Create', title: 'Design the landing page', description: 'The offer appears first, with one clear action for visitors.', Icon: Layers3 },
  { action: 'Market', title: 'Adapt the idea for a campaign', description: 'Turn the page’s main message into a social ad and an email to site owners.', Icon: Megaphone },
  { action: 'Grow', title: 'Measure what happens next', description: 'Track completed audit requests by source. Test the call to action if visitors drop off.', Icon: ChartNoAxesColumn },
] as const;

const offer = 'Find out what your website could do better.';

export default function StudioHero() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const { action, title, description } = scenes[active];

  return (
    <section id="home" className="studio-hero" data-scene={active} aria-labelledby="studio-title">
      <div className="studio-orbit" aria-hidden="true"><i /><i /><i /><i /></div>
      <div className="studio-container studio-hero-layout">
        <div className="studio-hero-content">
          <p className="studio-label">Independent marketing &amp; creative agency</p>
          <h1 id="studio-title"><span>Create.</span> <span>Market.</span> <span>Grow.</span></h1>
          <p>We design brands and websites, run campaigns, and measure what brings in customers.</p>
          <div className="studio-actions">
            <a className="studio-button" data-magnetic href="#audit">Get a free website audit <ArrowUpRight size={18} aria-hidden="true" /></a>
            <a className="studio-button studio-button-outline" data-magnetic href="#process">See how we work <ArrowDown size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <section className="studio-hero-brief" aria-label="Studio concept for a website audit campaign" data-reveal>
          <div className="studio-hero-brief-header"><strong>Website audit campaign</strong><span>Studio concept</span></div>
          <div className="studio-hero-scenes" role="group" aria-label="Explore the campaign">
            {scenes.map(({ action: name, Icon }, index) => (
              <button type="button" key={name} aria-pressed={active === index} aria-controls="studio-hero-preview" onClick={() => setActive(index)}>
                <Icon size={17} aria-hidden="true" />{name}
              </button>
            ))}
          </div>
          <LayoutGroup id="studio-campaign">
          <div id="studio-hero-preview">
            <div className="studio-hero-scene" key={action}>
              {active === 0 && <div className="studio-hero-landing">
                <Image src="/velnora-hero-web.webp" alt="" fill sizes="(min-width: 970px) 42vw, 87vw" loading="eager" />
                <div><span>VELNORA / FREE AUDIT</span><motion.strong layoutId={reduced ? undefined : 'audit-offer'}>{offer}</motion.strong><small>Get a free audit <ArrowUpRight size={13} aria-hidden="true" /></small></div>
              </div>}
              {active === 1 && <div className="studio-hero-campaign">
                <div><span>Social ad</span><motion.strong layoutId={reduced ? undefined : 'audit-offer'}>{offer}</motion.strong><motion.small layoutId={reduced ? undefined : 'audit-action'}>Free website audit <ArrowUpRight size={13} aria-hidden="true" /></motion.small></div>
                <div><span>Email subject</span><strong>Is your website making it easy to inquire?</strong><small>Audience: business owners with an existing site</small></div>
              </div>}
              {active === 2 && <div className="studio-hero-measurement">
                <div aria-label="From campaign visit to audit form to audit request">
                  {['Audit page visit', 'Audit form', 'Audit request'].map((stage, index) => (
                    <motion.span key={stage} layoutId={!reduced && index === 0 ? 'audit-action' : undefined}>{stage}{index < 2 && <ArrowRight size={15} aria-hidden="true" />}</motion.span>
                  ))}
                </div>
                <dl><dt>Measure</dt><dd>Completed requests by source</dd><dt>Test</dt><dd>Call to action on the audit page</dd></dl>
              </div>}
            </div>
            <div className="studio-hero-brief-caption">
              <div aria-live="polite"><h2>{title}</h2><p>{description}</p></div>
              <a className="studio-text-link" href={'#' + departmentLinks[active].anchor}>Explore {action} services <ArrowUpRight size={17} aria-hidden="true" /></a>
            </div>
          </div>
          </LayoutGroup>
        </section>
      </div>
      <ServicesMarquee />
    </section>
  );
}
