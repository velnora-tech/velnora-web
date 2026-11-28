'use client';

import { useState } from 'react';
import ServicePrice from '@/components/ServicePrice';
import type { PricingItem } from '@/lib/api';

function featureRows(offers: PricingItem[]) {
  const rows = new Map<string, { label: string; values: Map<number, string[]> }>();

  for (const offer of offers) {
    for (const feature of offer.features ?? []) {
      const clean = feature.trim();
      if (!clean) continue;
      const quantity = /^(\d+)\s+(?:(?:social media |static )?posts|reels)$/i.exec(clean);
      const label = quantity ? (clean.toLowerCase().endsWith('reels') ? 'Reels' : 'Posts') : clean;
      const key = label.toLowerCase();
      const row = rows.get(key) ?? { label, values: new Map<number, string[]>() };
      const values = row.values.get(offer.id) ?? [];
      if (!values.includes(clean)) row.values.set(offer.id, [...values, clean]);
      rows.set(key, row);
    }
  }

  return [...rows.values()].sort((first, second) => second.values.size - first.values.size);
}

export default function OfferComparison({ offers, onRequest }: { offers: PricingItem[]; onRequest: (offer: PricingItem) => void }) {
  const [selected, setSelected] = useState(() => offers.slice(0, 3).map(({ id }) => id));
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const plans = offers.filter(({ id }) => selected.includes(id));
  const allRows = featureRows(plans);
  const rows = differencesOnly ? allRows.filter(({ values }) => {
    const entries = plans.map(({ id }) => (values.get(id) ?? []).map((text) => text.toLowerCase()).sort().join('\n'));
    return new Set(entries).size > 1;
  }) : allRows;
  const notes = plans.map(({ description }) => description?.trim() || '');
  const showNotes = notes.some(Boolean) && (!differencesOnly || new Set(notes).size > 1);

  return (
    <section className="studio-compare" aria-label="Plan comparison">
      {offers.length > 3 && (
        <fieldset className="studio-compare-choices">
          <legend>Choose up to three offers</legend>
          {offers.map(({ id, name }) => (
            <label key={id}>
              <input type="checkbox" checked={selected.includes(id)}
                disabled={selected.length === 3 && !selected.includes(id)}
                onChange={(event) => {
                  const checked = event.target.checked;
                  setSelected((current) => checked ? [...current, id] : current.filter((value) => value !== id));
                }} /> {name}
            </label>
          ))}
        </fieldset>
      )}
      {plans.length < 2 ? <p role="status">Select at least two offers to compare.</p> : (
        <>
          <div className="studio-compare-options">
            <p className="studio-compare-note">“Not listed” means the published plan doesn’t specify this deliverable.</p>
            <label><input type="checkbox" checked={differencesOnly} onChange={(event) => setDifferencesOnly(event.target.checked)} /> Show differences only</label>
          </div>
          <div className="studio-compare-scroll" tabIndex={0} role="region" aria-label="Comparison table, scroll horizontally on small screens">
            <table>
              <caption className="sr-only">Compare published prices and deliverables</caption>
              <thead><tr><th scope="col">Plan details</th>{plans.map((offer) => <th scope="col" key={offer.id}>{offer.name}<div className="studio-offer-price"><ServicePrice item={offer} /></div></th>)}</tr></thead>
              <tbody>
                {showNotes && <tr><th scope="row">Scope notes</th>
                  {plans.map(({ id, description }) => <td key={id}>{description || <span className="studio-compare-note">Not listed</span>}</td>)}
                </tr>}
                {rows.map(({ label, values }) => <tr key={label}>
                  <th scope="row">{label}</th>
                  {plans.map(({ id }) => <td key={id}>{values.get(id)?.join(' · ') ?? <span className="studio-compare-note">Not listed</span>}</td>)}
                </tr>)}
                {differencesOnly && rows.length === 0 && !showNotes && <tr><td colSpan={plans.length + 1}>These offers list the same scope and deliverables.</td></tr>}
                <tr><th scope="row">Next step</th>{plans.map((offer) => <td key={offer.id}>
                  <a href="#contact" className="studio-text-link" onClick={() => onRequest(offer)}>Request {offer.name}</a>
                </td>)}</tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
