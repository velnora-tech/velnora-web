'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Check, ChevronDown, Repeat2, Zap } from 'lucide-react';
import ServicePrice from '@/components/ServicePrice';
import { formatServicePrice, getEffectivePrice, pricingApi, type DepartmentItem, type DepartmentPillar, type PricingItem } from '@/lib/api';
import { catalogTabs, departmentLinks } from './serviceLinks';
import OfferComparison from './OfferComparison';

const startingPoints = [
  ['CREATE', 'Build or refresh a brand', 'These services help you define how the business looks and what people see first.'],
  ['MARKET', 'Reach more people', 'These services help people discover you through search, ads, and campaigns.'],
  ['GROW', 'Turn visits into inquiries', 'These services help you identify where potential customers drop off and what to test.'],
] as const;

function requestOffer(item: PricingItem) {
  const suffix = !item.price_suffix ? '' : item.price_suffix === 'onwards' ? ' onwards' : ' / ' + item.price_suffix;
  const budget = formatServicePrice(getEffectivePrice(item)) + suffix;
  window.dispatchEvent(new CustomEvent('studio_inquiry_service', { detail: { name: item.name, budget } }));
}

export default function ServiceCatalog({ departments, departmentError }: { departments: DepartmentItem[] | null; departmentError: boolean }) {
  const [tab, setTab] = useState<typeof catalogTabs[number]['key']>('departments');
  const [pricing, setPricing] = useState<PricingItem[] | null>(null);
  const [pricingError, setPricingError] = useState(false);
  const [pillar, setPillar] = useState<DepartmentPillar | null>(null);
  const [comparison, setComparison] = useState<typeof tab | null>(null);
  const [attempt, setAttempt] = useState(0);
  const controls = useRef<(HTMLButtonElement | null)[]>([]);
  const viewingPrices = tab !== 'departments';

  useEffect(() => {
    const applyHash = () => {
      const match = catalogTabs.find(({ anchor }) => `#${anchor}` === window.location.hash);
      if (match) setTab(match.key);
      if (window.location.hash === '#core-departments') setPillar(null);
      const department = departmentLinks.find(({ anchor }) => '#' + anchor === window.location.hash);
      if (department) {
        setPillar(department.label.toUpperCase() as DepartmentPillar);
        setTab('departments');
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  useEffect(() => {
    if (!viewingPrices || pricing !== null) return;
    const controller = new AbortController();
    pricingApi.list(controller.signal).then((items) => {
      if (!controller.signal.aborted) setPricing(items.filter((item) => item.enabled !== false));
    }).catch(() => {
      if (!controller.signal.aborted) setPricingError(true);
    });
    return () => controller.abort();
  }, [viewingPrices, pricing, attempt]);

  const visibleDepartments = departments?.filter((item) => !pillar || item.pillar === pillar);

  return (
    <div className="studio-catalog" aria-labelledby="service-catalog-title" tabIndex={-1} data-reveal>
      {catalogTabs.map(({ anchor }) => <span key={anchor} id={anchor} className="studio-catalog-anchor" />)}
      <div className="studio-catalog-heading">
        <h3 id="service-catalog-title">Services &amp; pricing</h3>
        <p>{tab === 'departments' ? 'Explore the scope of each department.' : tab === 'single' ? 'One-time deliverables with a defined scope.' : 'Monthly support with deliverables you can compare.'}</p>
      </div>
      <div className="studio-catalog-tabs" role="tablist" aria-label="Service catalog">
        {catalogTabs.map(({ key, label }, index) => (
          <button key={key} ref={(element) => { controls.current[index] = element; }} id={`catalog-tab-${key}`} role="tab" type="button"
            aria-selected={tab === key} aria-controls={`catalog-panel-${key}`} tabIndex={tab === key ? 0 : -1} onClick={() => setTab(key)}
            onKeyDown={(event) => {
              let next: number;
              if (event.key === 'ArrowRight') next = (index + 1) % catalogTabs.length;
              else if (event.key === 'ArrowLeft') next = (index + catalogTabs.length - 1) % catalogTabs.length;
              else if (event.key === 'Home') next = 0;
              else if (event.key === 'End') next = catalogTabs.length - 1;
              else return;
              event.preventDefault();
              setTab(catalogTabs[next].key);
              controls.current[next]?.focus();
            }}>{label}</button>
        ))}
      </div>
      {catalogTabs.map(({ key }) => {
        const offers = key === 'departments' ? [] : pricing?.filter((item) => item.category === key) ?? [];
        const comparing = comparison === key && offers.length > 1;
        return <div key={key} id={`catalog-panel-${key}`} role="tabpanel" aria-labelledby={`catalog-tab-${key}`} className="studio-catalog-panel" hidden={tab !== key} tabIndex={0}>
          {key === 'departments' ? (
            <>
              <div className="studio-starting-points" role="group" aria-label="Find your starting point">
                <strong>What do you need help with?</strong>
                <div>
                  <button type="button" aria-pressed={pillar === null} onClick={() => setPillar(null)}>All services</button>
                  {startingPoints.map(([id, label]) => <button key={id} type="button" aria-pressed={pillar === id} onClick={() => setPillar(id)}>{label}</button>)}
                </div>
                <p aria-live="polite">{startingPoints.find(([id]) => id === pillar)?.[2] ?? 'Browse the full catalog or choose a goal to narrow it down.'}</p>
              </div>
              {departmentError ? <p>The service catalog is temporarily unavailable. <a href="#contact" className="studio-text-link">Ask about a service</a></p>
              : departments === null ? <p role="status">Loading services…</p>
                : visibleDepartments?.length === 0 ? <p role="status">No published services match this selection.</p>
                  : <ul className="studio-catalog-grid">
                    {visibleDepartments?.map((item) => (
                      <li key={item.id} className="studio-catalog-item">
                        <p className="studio-label">{item.pillar}</p>
                        <h4>{item.name}</h4>
                        <p>{item.scope}</p>
                        {item.fulfillment && <p className="studio-catalog-note">{item.fulfillment}</p>}
                        {item.deliverables.length > 0 && <details><summary>What’s included <ChevronDown size={16} aria-hidden="true" /></summary><ul>{item.deliverables.map((feature, index) => <li key={index}>{feature}</li>)}</ul></details>}
                        <Link className="studio-text-link" href={'/services/' + item.id} aria-label={'Explore ' + item.name}>View service details <ArrowUpRight size={16} aria-hidden="true" /></Link>
                      </li>
                    ))}
                  </ul>}
            </>
          ) : pricingError ? (
            <div role="status"><p>Could not load current pricing.</p><button type="button" className="studio-text-link" onClick={() => { setPricingError(false); setAttempt((value) => value + 1); }}>Try again</button></div>
          ) : pricing === null ? <p role="status">Loading current pricing…</p>
            : offers.length === 0 ? <p>No offers are currently published in this category.</p>
              : <>
                  {offers.length > 1 && <div className="studio-compare-toolbar">
                    <button type="button" className="studio-button studio-button-outline" aria-expanded={comparing}
                      aria-controls={'compare-' + key} onClick={() => setComparison(comparing ? null : key)}>
                      {comparing ? 'Back to offers' : 'Compare plans'}
                    </button>
                  </div>}
                  <div id={'compare-' + key} hidden={!comparing}>
                    {comparing && tab === key && <OfferComparison offers={offers} onRequest={requestOffer} />}
                  </div>
                  <ul className="studio-catalog-grid studio-offer-grid" data-format={key} hidden={comparing}>
                    {offers.map((item) => <OfferCard key={item.id} item={item} />)}
                  </ul>
                </>}

        </div>;
      })}
    </div>
  );
}

function OfferCard({ item }: { item: PricingItem }) {
  const effectivePrice = getEffectivePrice(item);
  const discounted = effectivePrice < item.price;
  const recurring = item.category === 'monthly';
  const Icon = recurring ? Repeat2 : Zap;
  const features = item.features ?? [];
  return (
    <li className="studio-catalog-item studio-offer-card" data-discounted={discounted}>
      <div className="studio-offer-type"><Icon size={17} aria-hidden="true" /> {recurring ? 'Monthly retainer' : 'One-time sprint'}</div>
      <h4>{item.name}</h4>
      <div className="studio-offer-price"><ServicePrice item={item} /></div>
      {item.description && <p>{item.description}</p>}
      {features.length > 0 && (
        <div className="studio-offer-features">
          <p>Included</p>
          <ul>{features.slice(0, 3).map((feature, index) => <li key={index}><Check size={16} aria-hidden="true" />{feature}</li>)}</ul>
          {features.length > 3 && (
            <details><summary>View {features.length - 3} more <ChevronDown size={16} aria-hidden="true" /></summary>
              <ul>{features.slice(3).map((feature, index) => <li key={index}><Check size={16} aria-hidden="true" />{feature}</li>)}</ul>
            </details>
          )}
        </div>
      )}
      <a className={`studio-button studio-offer-action${discounted ? '' : ' studio-button-outline'}`} href="#contact" aria-label={`Request ${item.name}`} onClick={() => requestOffer(item)}>
        Request {item.name} <ArrowUpRight size={17} aria-hidden="true" />
      </a>
    </li>
  );
}
