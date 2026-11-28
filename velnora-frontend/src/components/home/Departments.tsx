'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, ChevronDown, Layers, Mail, Megaphone, TrendingUp } from 'lucide-react';
import { departmentApi, type DepartmentItem } from '@/lib/api';
import ServiceCatalog from './ServiceCatalog';
import { departmentLinks } from './serviceLinks';

const departments = [
  { id: 'CREATE', name: 'Create', text: 'Give people a reason to remember you.', focus: 'Brand, websites & creative', Icon: Layers, services: ['Brand identity', 'Websites and landing pages', 'Photo, video, and campaign creative'] },
  { id: 'MARKET', name: 'Market', text: 'Meet customers where they already look.', focus: 'Campaigns, media & search', Icon: Megaphone, services: ['Social and email campaigns', 'Meta and Google ads', 'Technical and content SEO'] },
  { id: 'GROW', name: 'Grow', text: 'Find what turns interest into customers.', focus: 'Strategy, conversion & reporting', Icon: TrendingUp, services: ['Growth strategy and lead generation', 'Funnel and conversion audits', 'Tracking and reporting'] },
] as const;

function DepartmentExample({ department }: { department: typeof departments[number]['id'] }) {
  return <figure className="studio-department-example" data-department={department}>
    <figcaption>Studio example <span>Website audit</span></figcaption>
    {department === 'CREATE' && <div className="studio-example-create">
      <div><span>Landing page</span><strong>See what your site could do better.</strong></div>
      <span>Get a free audit <ArrowUpRight size={13} aria-hidden="true" /></span>
    </div>}
    {department === 'MARKET' && <div className="studio-example-market">
      <div><span><Megaphone size={14} aria-hidden="true" /> Social ad</span><strong>Spot what’s slowing your site down.</strong></div>
      <div><span><Mail size={14} aria-hidden="true" /> Email subject</span><strong>Is it easy to inquire on your website?</strong></div>
    </div>}
    {department === 'GROW' && <div className="studio-example-grow">
      <ol aria-label="Audit request journey">
        <li>Page visit <ArrowRight size={14} aria-hidden="true" /></li>
        <li>Audit form <ArrowRight size={14} aria-hidden="true" /></li>
        <li>Request sent</li>
      </ol>
      <p><strong>First test</strong> Try moving the audit button higher on the page.</p>
    </div>}
  </figure>;
}

export default function Departments() {
  const [selected, setSelected] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [catalog, setCatalog] = useState<DepartmentItem[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  useEffect(() => {
    const selectDepartment = () => {
      const index = departmentLinks.findIndex(({ anchor }) => window.location.hash === `#${anchor}`);
      if (index >= 0) {
        setSelected(index);
        setHovered(null);
      }
    };
    selectDepartment();
    window.addEventListener('hashchange', selectDepartment);
    return () => window.removeEventListener('hashchange', selectDepartment);
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    departmentApi.list(controller.signal).then((items) => {
      if (!controller.signal.aborted) setCatalog(items.filter((item) => item.published));
    }).catch(() => {
      if (!controller.signal.aborted) setLoadError(true);
    });
    return () => controller.abort();
  }, []);

  return (
    <section id="services" className="studio-section studio-container" aria-labelledby="services-title">
      <div className="studio-section-intro" data-reveal>
        <span className="studio-label">Services</span>
        <h2 id="services-title">What are you working on?</h2>
        <p>Start with the work you need today. We can connect the rest as your plans take shape.</p>
      </div>
      <div className="studio-departments" data-reveal onPointerLeave={() => setHovered(null)}>
        {departments.map(({ id, name, text, focus, Icon, services }, index) => {
          const matching = catalog?.filter((item) => item.pillar === id);
          const capabilityNames = matching === undefined ? services : matching.map((item) => item.name);
          const expanded = (hovered ?? selected) === index;
          return (
            <article className="studio-department" key={id} id={departmentLinks[index].anchor} tabIndex={-1} data-active={expanded}
              onPointerEnter={(event) => {
                if (event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 970px) and (hover: hover)').matches) return;
                if (document.activeElement?.matches('.studio-department-body :focus-visible')) return;
                setHovered(index);
              }}>
              <h3>
                <button className="studio-department-toggle" type="button" aria-expanded={expanded} aria-controls={`department-${id}`}
                  onClick={() => { setSelected(index); setHovered(null); }}>
                  <Icon size={23} aria-hidden="true" /><span>{name}<span className="sr-only"> services</span></span><ChevronDown size={18} aria-hidden="true" />
                </button>
              </h3>
              <div id={`department-${id}`} inert={!expanded} className="studio-department-body"
                onFocusCapture={(event) => {
                  if (event.target.matches(':focus-visible')) {
                    setSelected(index);
                    setHovered(null);
                  }
                }}>
                <p>{focus}</p>
                <p className="studio-department-intro">{text}</p>
                <DepartmentExample department={id} />
                <div className="studio-department-detail">
                  {capabilityNames.length > 0 && <ul>{matching
                    ? matching.map((service) => <li key={service.id}><Link href={'/services/' + service.id}>{service.name}</Link></li>)
                    : capabilityNames.map((service) => <li key={service}>{service}</li>)}</ul>}
                  <a className="studio-text-link" href="#contact" onClick={() => window.dispatchEvent(new CustomEvent('studio_inquiry_goal', { detail: id.toLowerCase() }))}>Discuss {name.toLowerCase()} services <ArrowUpRight size={16} aria-hidden="true" /></a>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <ServiceCatalog departments={catalog} departmentError={loadError} />
    </section>
  );
}
