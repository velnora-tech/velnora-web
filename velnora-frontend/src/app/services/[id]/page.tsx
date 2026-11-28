import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Check } from 'lucide-react';
import { cache } from 'react';
import { departmentApi } from '@/lib/api';
import HomeHeader from '@/components/home/HomeHeader';
import HomeMotion from '@/components/home/HomeMotion';
import { StudioFooter } from '@/components/home/StudioContent';
import StudioInquiry from '@/components/home/StudioInquiry';
import { serviceExamples } from '@/components/home/serviceExamples';
import '../../studio-home.css';
import '../../studio-discovery.css';

type PageProps = { params: Promise<{ id: string }> };

const getService = cache(async (id: string) => {
  if (!/^[1-9]\d*$/.test(id) || !Number.isSafeInteger(Number(id))) return null;
  return departmentApi.list(AbortSignal.timeout(8000))
    .then((items) => items.find((item) => item.published && item.id === Number(id)) ?? null)
    .catch(() => undefined);
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const service = await getService((await params).id);
  return service ? { title: service.name + ' | VELNORA', description: service.scope } : { title: 'Services | VELNORA', robots: { index: false } };
}

export default async function ServicePage({ params }: PageProps) {
  const service = await getService((await params).id);
  if (service === null) notFound();

  const example = service && serviceExamples[service.icon];
  return (
    <HomeMotion>
      <a className="studio-skip" href="#main-content">Skip to content</a>
      <HomeHeader homePath="/" />
      <main id="main-content" tabIndex={-1}>
        <div className="studio-section studio-container studio-service-page">
          <Link href="/#core-departments" className="studio-text-link"><ArrowLeft size={17} aria-hidden="true" /> All services</Link>
          {service ? (
            <>
              <div className="studio-service-intro">
                <div className="studio-section-intro">
                  <p className="studio-label">{service.pillar} / Services</p>
                  <h1>{service.name}</h1>
                  <p>{service.scope}</p>
                  {service.fulfillment && <p className="studio-service-fulfillment">{service.fulfillment}</p>}
                  <a href="#contact" className="studio-button">Discuss this service <ArrowUpRight size={17} aria-hidden="true" /></a>
                </div>
                {example && <section className="studio-service-example" aria-labelledby="example-title">
                  <p className="studio-label">Studio example</p>
                  <h2 id="example-title">{example.title}</h2>
                  <dl>{example.notes.map(([label, detail]) => <div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}</dl>
                </section>}
              </div>
              <div className="studio-service-info">
                {service.deliverables?.length > 0 && <section aria-labelledby="deliverables-title">
                  <h2 id="deliverables-title">What you get</h2>
                  <ul>{service.deliverables.map((deliverable, index) => <li key={index}><Check size={17} aria-hidden="true" />{deliverable}</li>)}</ul>
                </section>}
                <section aria-labelledby="quote-title">
                  <h2 id="quote-title">Get a scoped quote</h2>
                  <p>Tell us your goal, what you already have, and when you need it. We’ll use that to confirm deliverables, timing, and costs before work begins.</p>
                  <div className="studio-actions">
                    <Link href="/#creative-sprints" className="studio-text-link">See one-time prices <ArrowUpRight size={17} aria-hidden="true" /></Link>
                    <Link href="/#growth-retainers" className="studio-text-link">See monthly plans <ArrowUpRight size={17} aria-hidden="true" /></Link>
                  </div>
                </section>
              </div>
            </>
          ) : <div className="studio-section-intro"><h1>Service details are temporarily unavailable.</h1><p>Tell us what you’re looking for and we’ll help you find the right service.</p></div>}
        </div>
        <section className="studio-section studio-section-alt" id="contact" aria-labelledby="service-contact">
          <div className="studio-container studio-split">
            <div className="studio-section-intro">
              <h2 id="service-contact">Tell us what you need.</h2>
              <p>Share your goal, budget, and timing. We’ll reply by email with questions or a time to talk.</p>
            </div>
            <StudioInquiry service={service && { name: service.name, goal: service.pillar.toLowerCase() }} />
          </div>
        </section>
      </main>
      <StudioFooter homePath="/" />
    </HomeMotion>
  );
}
