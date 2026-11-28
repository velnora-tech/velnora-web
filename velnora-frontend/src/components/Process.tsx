'use client';

import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, ClipboardCheck, Compass, Flag, Search, Target, Workflow } from 'lucide-react';

const steps = [
  ['Discovery & fit', 'We review your goals, audience, budget, and timeline together.', 'A shared brief and a clear next step', Compass],
  ['Strategy & agreement', 'We agree on the scope, milestones, costs, and how to measure progress.', 'A growth roadmap and agreed scope of work', Target],
  ['Onboarding & research', 'We gather brand assets and review your competitors, audience, and current performance.', 'A research summary and starting benchmarks', Search],
  ['Production sprint', 'We build the agreed work and share drafts as the project progresses.', 'Work in progress to review and respond to', Workflow],
  ['Quality & client approval', 'We test the work and address your feedback before sign-off.', 'A launch checklist and final work for approval', ClipboardCheck],
  ['Handover & growth', 'We transfer the agreed assets and share performance reporting where it applies.', 'Your final assets and next steps', Flag],
] as const;

const railHeight = steps.length * 100;
const railPoints = [
  { x: 60, y: 0 },
  ...steps.map((_, index) => ({ x: index % 2 === 0 ? 78 : 42, y: index * 100 + 50 })),
  { x: 60, y: railHeight },
];
const railPath = railPoints.slice(1).reduce((path, point, index) => {
  const previous = railPoints[index];
  const midpoint = (previous.y + point.y) / 2;
  return path + ` C ${previous.x} ${midpoint}, ${point.x} ${midpoint}, ${point.x} ${point.y}`;
}, 'M 60 0');

export default function Process() {
  const timeline = useRef<HTMLDivElement>(null);
  const [currentStep, setCurrentStep] = useState(-1);
  const { scrollYProgress } = useScroll({
    target: timeline,
    offset: ['start 60%', 'end 60%'],
  });
  const clipPath = useTransform(scrollYProgress, (progress) => `inset(0 0 ${(1 - progress) * 100}% 0)`);

  useMotionValueEvent(scrollYProgress, 'change', (progress) => {
    setCurrentStep(Math.floor(progress * steps.length + 0.5) - 1);
  });

  return (
    <section id="process" className="agency-section agency-panel agency-process" aria-labelledby="process-heading">
      <div className="agency-container agency-process-layout">
        <div className="agency-process-intro">
          <p className="agency-label">Our process</p>
          <h2 id="process-heading" className="agency-heading" data-entrance="rise">From first brief to launch.</h2>
          <p>See how we work together and what you’ll have in hand at each stage.</p>
          <a className="agency-button" href="#contact">Book a discovery call <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>

        <div className="agency-timeline" ref={timeline}>
          <svg className="agency-timeline-rail" viewBox={`0 0 120 ${railHeight}`} preserveAspectRatio="none" aria-hidden="true">
            <path className="agency-timeline-track" d={railPath} vectorEffect="non-scaling-stroke" />
          </svg>
          <motion.svg className="agency-timeline-rail agency-timeline-progress" viewBox={`0 0 120 ${railHeight}`} preserveAspectRatio="none" aria-hidden="true" style={{ clipPath }}>
            <path d={railPath} vectorEffect="non-scaling-stroke" />
          </motion.svg>
          <ol className="agency-steps" role="list">
            {steps.map(([title, description, takeaway, Icon], index) => (
              <li key={title} data-reached={index <= currentStep} data-current={index === currentStep}>
                <div className="agency-step-marker" aria-hidden="true">
                  <span className="agency-step-number">{String(index + 1).padStart(2, '0')}</span>
                </div>
                <div className="agency-step-card" data-entrance="rise">
                  <div className="agency-step-heading">
                    <span><Icon size={19} aria-hidden="true" /></span>
                    <h3>{title}</h3>
                  </div>
                  <p>{description}</p>
                  <dl className="agency-step-takeaway">
                    <dt>What you get</dt>
                    <dd>{takeaway}</dd>
                  </dl>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
