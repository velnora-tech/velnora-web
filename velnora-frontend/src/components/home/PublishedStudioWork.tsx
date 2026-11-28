import Link from 'next/link';
import type { CaseStudyData, WebsiteProfile } from '@/lib/api';

export function CaseStudyCards({ items }: { items: CaseStudyData[] }) {
  return <div className="studio-public-grid">
    {items.map((item) => <article className="studio-public-card" key={item.id}>
      {item.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="studio-team-photo" src={item.coverImage} alt={item.coverAlt ?? ''} loading="lazy" width={480} height={420} />
      )}
      <p className="studio-label">{item.cat}</p>
      <h3>{item.client}</h3>
      {item.industry && <p>{item.industry}</p>}
      <p>{item.desc}</p>
      {item.modalDetails && Object.values(item.modalDetails).some(Boolean) && <details>
        <summary>Read case study</summary>
        <dl>{Object.entries(item.modalDetails).map(([label, body]) => body && <div key={label}><dt>{label}</dt><dd>{body}</dd></div>)}</dl>
      </details>}
    </article>)}
  </div>;
}

export function QuoteCards({ items }: { items: WebsiteProfile[] }) {
  return <div className="studio-public-grid">
    {items.map((item) => <figure className="studio-public-card" key={item.id}>
      <blockquote>{item.body}</blockquote>
      <figcaption><strong>{item.name}</strong>{item.role && <p>{item.role}</p>}</figcaption>
    </figure>)}
  </div>;
}

export function ClientQuotes({ items }: { items: WebsiteProfile[] }) {
  if (!items.length) return null;
  return <section className="studio-container studio-section" id="client-quotes" aria-labelledby="client-quotes-title">
    <div className="studio-section-intro"><h2 id="client-quotes-title">From our clients.</h2></div>
    <QuoteCards items={items.slice(0, 3)} />
    <Link className="studio-text-link studio-public-more" href="/client-quotes">All client quotes →</Link>
  </section>;
}

export function SelectedWork({ items }: { items: CaseStudyData[] }) {
  if (!items.length) return null;
  return <section className="studio-section studio-container" id="work" aria-labelledby="selected-work-title">
    <div className="studio-section-intro"><h2 id="selected-work-title">Selected work.</h2></div>
    <CaseStudyCards items={items.slice(0, 3)} />
    <Link className="studio-text-link studio-public-more" href="/case-studies">All case studies →</Link>
  </section>;
}
