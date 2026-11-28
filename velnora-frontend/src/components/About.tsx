import { ArrowUpRight, Check } from 'lucide-react';

const pillars = [
  { id: 'create', label: 'Create', title: 'Build or refresh your brand', description: 'Give customers a consistent experience wherever they encounter your business.', examples: ['Brand identity and guidelines', 'Websites and landing pages', 'Photography, video, and campaign creative'] },
  { id: 'market', label: 'Market', title: 'Reach the right audience', description: 'Help customers discover your brand through the channels they already use.', examples: ['Social media and email campaigns', 'Meta and Google advertising', 'Technical and content SEO'] },
  { id: 'grow', label: 'Grow', title: 'Turn interest into leads', description: 'Find where customers drop off and focus on the changes that can improve conversion.', examples: ['Growth strategy and lead generation', 'Sales funnel and conversion audits', 'Performance tracking and reporting'] },
];

const commitments = [
  ['Reporting', 'Live dashboard and weekly calls'],
  ['Strategy', 'A custom growth roadmap'],
  ['Communication', 'Dedicated Slack channel and project manager'],
  ['Pricing', 'Transparent, flexible plans'],
  ['Results', 'Revenue-focused KPIs'],
];

export default function About() {
  return (
    <section id="about" className="agency-section agency-about" aria-labelledby="about-title">
      <div className="agency-container">
        <div className="agency-split agency-section-intro" data-entrance="heading">
          <div>
            <p className="agency-label">About VELNORA</p>
            <h2 id="about-title" className="agency-heading">From first impression to first inquiry.</h2>
          </div>
          <p>Start with your goal. VELNORA brings together strategy, design, and marketing so you can build your brand, reach new customers, or convert more of the traffic you already have.</p>
        </div>

        <div className="agency-pillars">
          {pillars.map(({ id, label, title, description, examples }) => (
            <article key={id} className="agency-pillar" data-entrance="rise">
              <span className="agency-pillar-name">{label}</span>
              <h3>{title}</h3>
              <p>{description}</p>
              <ul>
                {examples.map((example) => (
                  <li key={example}><Check size={16} aria-hidden="true" />{example}</li>
                ))}
              </ul>
              <a href={`#services-${id}`} className="agency-text-link">Explore {label} services <ArrowUpRight size={16} aria-hidden="true" /></a>
            </article>
          ))}
        </div>

        <div className="agency-commitments" data-entrance="rule">
          <div className="agency-commitments-header">
            <h3>What working together looks like</h3>
            <a href="#process" className="agency-text-link">See our process</a>
          </div>
          <dl>{commitments.map(([label, description]) => (
            <div key={label}><dt>{label}</dt><dd>{description}</dd></div>
          ))}</dl>
        </div>
      </div>
    </section>
  );
}
