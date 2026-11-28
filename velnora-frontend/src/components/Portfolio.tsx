'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight, RefreshCw, X } from 'lucide-react';
import { portfolioApi, type CaseStudyData } from '@/lib/api';

function ProjectCover({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;

  return (
    <span className="agency-project-cover">
      <Image src={src} alt={alt} fill unoptimized onError={() => setFailed(true)} />
    </span>
  );
}

export default function Portfolio() {
  const [studies, setStudies] = useState<CaseStudyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState<CaseStudyData | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let current = true;
    let revision = 0;
    const load = async () => {
      const request = ++revision;
      try {
        const data = await portfolioApi.list();
        if (current && request === revision) {
          setStudies(Array.isArray(data) ? data : []);
          setLoadFailed(false);
        }
      } catch {
        if (current && request === revision) setLoadFailed(true);
      } finally {
        if (current && request === revision) setLoading(false);
      }
    };
    const update = () => void load();
    void load();
    window.addEventListener('velnora_portfolio_updated', update);
    return () => {
      current = false;
      window.removeEventListener('velnora_portfolio_updated', update);
    };
  }, [attempt]);

  useEffect(() => {
    const panel = dialog.current;
    if (!selected || !panel) return;
    const trigger = document.activeElement;
    panel.showModal();
    document.documentElement.classList.add('overflow-hidden');
    document.body.classList.add('overflow-hidden');
    return () => {
      panel.close();
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
      if (trigger instanceof HTMLElement) trigger.focus({ preventScroll: true });
    };
  }, [selected]);

  const showingSamples = studies.length > 0 && studies.every((study) => study.sample);
  const categories = ['All', ...new Set(studies.map((study) => study.cat).filter(Boolean))];
  const active = categories.includes(filter) ? filter : 'All';
  const visible = active === 'All' ? studies : studies.filter((study) => study.cat === active);

  return (
    <section id="portfolio" className="agency-section agency-work" aria-labelledby="work-title">
      <div id="work" className="agency-anchor" />
      <div className="agency-container">
        <div className="agency-split agency-section-intro" data-entrance="heading">
          <div>
            <p className="agency-label">Case studies</p>
            <h2 id="work-title" className="agency-heading">Selected work.</h2>
          </div>
          <p>See the decisions behind the work, from the first brief to the finished piece.</p>
        </div>
        {!loading && (showingSamples || !studies.length) && (
          <div className="agency-work-options">
            <p role="status">{showingSamples
              ? 'These case studies use fictional businesses and illustrative outcomes.'
              : loadFailed ? 'Case studies are temporarily unavailable.' : 'No case studies have been published yet.'}</p>
            {loadFailed && (
              <button type="button" className="agency-text-link" onClick={() => { setLoading(true); setAttempt(attempt + 1); }}>
                <RefreshCw size={15} aria-hidden="true" /> Reload published case studies
              </button>
            )}
          </div>
        )}
        {!loading && categories.length > 1 && (
          <div className="agency-filters" role="group" aria-label="Filter case studies">
            {categories.map((category) => (
              <button key={category} type="button" aria-pressed={active === category} onClick={() => setFilter(category)}>{category}</button>
            ))}
          </div>
        )}
        {loading ? (
          <p className="agency-work-status" role="status">Loading case studies…</p>
        ) : (
          <div className="agency-projects">
            {visible.map((study, index) => (
              <article key={study.id} data-entrance="media" data-featured={index === 0 && visible.length >= 3 && Boolean(study.coverImage)}>
                {study.coverImage && (
                  <button type="button" className="agency-project-open" aria-label={`Read case study for ${study.client}`} onClick={() => setSelected(study)}>
                    <ProjectCover key={study.coverImage} src={study.coverImage} alt={study.coverAlt || ''} />
                    <ArrowUpRight className="agency-project-arrow" size={22} aria-hidden="true" />
                  </button>
                )}
                <div className="agency-project-body">
                  <p className="agency-label">{[study.sample ? 'Fictional sample' : '', study.cat, study.industry].filter(Boolean).join(' · ')}</p>
                  <h3>{study.client}</h3>
                  {(study.modalDetails?.problem || study.desc) && (
                    <p>{study.modalDetails?.problem || study.desc}</p>
                  )}
                  {Boolean(study.deliverables?.length) && (
                    <ul className="agency-project-deliverables" aria-label={study.sample ? 'Proposed deliverables' : 'What we delivered'}>
                      {study.deliverables.slice(0, 3).map((item, index) => <li key={index}>{item}</li>)}
                    </ul>
                  )}
                  {study.result && study.metric && (
                    <div className="agency-project-result">
                      <strong>{study.result}</strong>
                      <span>{study.metric}{study.beforeAfter && <small>{study.beforeAfter}</small>}</span>
                    </div>
                  )}
                  {!study.coverImage && <button type="button" className="agency-text-link" aria-label={`Read case study for ${study.client}`} onClick={() => setSelected(study)}>Read case study <ArrowUpRight size={16} aria-hidden="true" /></button>}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <dialog ref={dialog} className="agency-case-dialog custom-scrollbar overflow-y-auto overscroll-contain" aria-labelledby="case-title" onCancel={() => setSelected(null)} onWheel={(event) => event.stopPropagation()} onTouchMove={(event) => event.stopPropagation()}>
        {selected && (
          <>
            <button type="button" className="agency-case-close" aria-label="Close case study" onClick={() => setSelected(null)}><X size={22} aria-hidden="true" /></button>
            <p className="agency-label">{selected.sample && 'Fictional sample · '}{selected.cat}</p>
            <h2 id="case-title" className="agency-heading">{selected.client}</h2>
            <p>{selected.industry}</p>
            {selected.result && selected.metric && <p className="agency-case-metric"><strong>{selected.result}</strong> {selected.metric} {selected.beforeAfter && <small>{selected.beforeAfter}</small>}</p>}
            {selected.desc && <p>{selected.desc}</p>}
            {Boolean(selected.deliverables?.length) && <ul>{selected.deliverables.map((item) => <li key={item}>{item}</li>)}</ul>}
            {([['Business challenge', selected.modalDetails?.problem], ['Strategic solution', selected.modalDetails?.solution], [selected.sample ? 'Intended outcome' : 'Outcome', selected.modalDetails?.outcome]]).map(([label, description]) => description && (
              <div className="agency-case-detail" key={label}><h3>{label}</h3><p>{description}</p></div>
            ))}
            <a href="#contact" className="agency-button" onClick={() => setSelected(null)}>Discuss a similar project <ArrowUpRight size={16} aria-hidden="true" /></a>
          </>
        )}
      </dialog>
    </section>
  );
}
