'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, FileText } from 'lucide-react';
import { useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion';

const steps = [
  { title: 'Discovery & fit', description: 'We discuss the problem, audience, budget, and timeline.', artifact: 'Discovery brief', fields: [['Goal', 'Help business owners spot what is holding back their website.'], ['First decision', 'Lead with a free mobile website audit.']] },
  { title: 'Strategy & agreement', description: 'We agree on the scope, milestones, costs, and how we’ll measure progress.', artifact: 'Scope of work', fields: [['Deliverables', 'Audit landing page, social ad, and measurement plan.'], ['Review point', 'Approve the page message before production.']] },
  { title: 'Onboarding & research', description: 'We gather assets and review the market, audience, and starting performance.', artifact: 'Research summary', fields: [['Audience', 'Business owners who already have a website.'], ['Question', 'What does someone need to know before running an audit?']] },
  { title: 'Production sprint', description: 'We make the agreed work and share drafts at specific review points.', artifact: 'Draft for review', fields: [['Review', 'Read the landing page on a phone and check that the offer is clear.'], ['Feedback', 'Flag unclear copy or steps that feel unnecessary.']] },
  { title: 'Quality & client approval', description: 'We test the work and address your feedback before sign-off.', artifact: 'Launch checklist', fields: [['Test', 'Run an audit on mobile and verify the results screen.'], ['Approve', 'Confirm the wording, links, and inquiry flow.']] },
  { title: 'Handover & growth', description: 'We transfer the agreed assets and review performance when it’s in scope.', artifact: 'Handover pack', fields: [['Files and access', 'Share the agreed campaign assets and publishing instructions.'], ['Next review', 'Check which channels brought completed audit requests.']] },
] as const;

function Deliverable({ step }: { step: typeof steps[number] }) {
  return <div className="studio-process-document">
    <p className="studio-process-document-label"><FileText size={17} aria-hidden="true" /> What you get</p>
    <p className="studio-process-document-title">{step.artifact}</p>
    <dl>{step.fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p className="studio-process-sample">Studio example · Website audit campaign</p>
  </div>;
}

export default function StudioProcess() {
  const timeline = useRef<HTMLOListElement>(null);
  const [current, setCurrent] = useState(0);
  const reduced = useReducedMotion();
  useEffect(() => {
    const applyHash = () => {
      const match = /^#process-step-([1-6])$/.exec(window.location.hash);
      if (match) setCurrent(Number(match[1]) - 1);
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);
  const { scrollYProgress } = useScroll({ target: timeline, offset: ['start 55%', 'end 55%'] });
  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    if (!reduced && window.matchMedia('(min-width: 970px)').matches) {
      setCurrent(Math.min(steps.length - 1, Math.floor(value * steps.length)));
    }
  });

  function selectStep(index: number) {
    setCurrent(index);
    if (!reduced && window.matchMedia('(min-width: 970px)').matches) {
      timeline.current?.children[index]?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  return (
    <section id="process" className="studio-section studio-process" aria-labelledby="process-title">
      <div className="studio-container">
        <div className="studio-section-intro studio-process-intro" data-reveal>
          <p className="studio-label">Our process</p>
          <h2 id="process-title">From first brief to launch.</h2>
          <p>Explore each step and see an example of what you’ll have in hand.</p>
        </div>
        <div className="studio-process-layout studio-process-tour">
          <ol className="studio-process-rail" ref={timeline}>
            {steps.map((step, index) => (
              <li key={step.title} id={'process-step-' + (index + 1)} data-reveal data-current={current === index}>
                <h3><button type="button" onClick={() => selectStep(index)} aria-current={current === index ? 'step' : undefined}>
                  <span>{String(index + 1).padStart(2, '0')}</span>{step.title}<ArrowUpRight size={17} aria-hidden="true" />
                </button></h3>
                <p>{step.description}</p>
                <div className="studio-process-inline"><Deliverable step={step} /></div>
              </li>
            ))}
          </ol>
          <aside className="studio-process-preview studio-process-pin" aria-label="Example deliverable for the selected stage">
            <div className="studio-process-position"><span>{steps[current].title}</span><span>{current + 1} / {steps.length}</span></div>
            <progress value={current + 1} max={steps.length} aria-label="Selected process stage" />
            <Deliverable key={current} step={steps[current]} />
          </aside>
        </div>
      </div>
    </section>
  );
}
