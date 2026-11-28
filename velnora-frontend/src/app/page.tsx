import HomeHeader from '@/components/home/HomeHeader';
import HomeMotion from '@/components/home/HomeMotion';
import StudioHero from '@/components/home/StudioHero';
import Departments from '@/components/home/Departments';
import StudioProcess from '@/components/home/StudioProcess';
import WebsiteAudit from '@/components/home/WebsiteAudit';
import DashboardPreview from '@/components/home/DashboardPreview';
import StudioInquiry from '@/components/home/StudioInquiry';
import ServiceShortcut from '@/components/home/ServiceShortcut';
import { ClientQuotes, SelectedWork } from '@/components/home/PublishedStudioWork';
import { portfolioApi, websiteProfilesApi } from '@/lib/api';
import { cache, Suspense } from 'react';
import TeamTree from './team/TeamTree';
import teamStyles from './team/team.module.css';
import { foundingOffer, StudioFAQ, StudioFooter, StudioInsights } from '@/components/home/StudioContent';
import './studio-home.css';
import './studio-discovery.css';
import './studio-experience.css';

async function HomepageWork() {
  const studies = await portfolioApi.list().catch(() => []);
  return <SelectedWork items={studies.filter((item) => item.published && !item.sample)} />;
}

const getWebsiteProfiles = cache(() => websiteProfilesApi.list().catch(() => null));

async function HomepageQuotes() {
  const profiles = (await getWebsiteProfiles()) ?? [];
  return <ClientQuotes items={profiles.filter((item) => item.kind === 'testimonial' && item.published)} />;
}

async function HomepageTeam() {
  const profiles = await getWebsiteProfiles();
  if (!profiles) return <p className="studio-public-more">Team profiles are temporarily unavailable.</p>;
  return <TeamTree members={profiles.filter((item) => item.kind === 'team' && item.published)} />;
}

export default function Home() {
  return (
    <HomeMotion>
      <link rel="preload" href="/fonts/spacegrotesk-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      <a className="studio-skip" href="#main-content">Skip to content</a>
      <HomeHeader />
      <main id="main-content" tabIndex={-1}>
        <StudioHero />
        <Departments />
        <Suspense fallback={null}><HomepageWork /></Suspense>
        <StudioProcess />
        <WebsiteAudit />
        <DashboardPreview />
        <section id="founding" className="studio-section studio-section-alt" aria-labelledby="founding-title">
          <div className="studio-container studio-split studio-founding">
            <div className="studio-section-intro" data-reveal>
              <p className="studio-label">Founding clients</p>
              <h2 id="founding-title">{foundingOffer.heading}</h2>
              <p>{foundingOffer.description}</p>
              <p className="studio-offer-terms">{foundingOffer.terms}</p>
            </div>
            <div className="studio-offer-form studio-founding-invite" data-reveal>
              <dl>
                <div><dt>Who it’s for</dt><dd>Businesses looking for a focused first project in branding, web, or marketing.</dd></div>
                <div><dt>First conversation</dt><dd>We’ll talk through your goal, what you already have, and where it makes sense to start.</dd></div>
              </dl>
              <StudioInquiry founding />
            </div>
          </div>
        </section>
        <StudioInsights />
        <section id="team" className={`studio-section ${teamStyles.section}`} aria-labelledby="team-title">
          <div className="studio-container">
            <div className={`studio-section-intro ${teamStyles.intro}`}>
              <h2 id="team-title">Meet the team.</h2>
              <p>Meet VELNORA’s founders and the people who lead our departments.</p>
            </div>
            <Suspense fallback={null}><HomepageTeam /></Suspense>
          </div>
        </section>
        <Suspense fallback={null}><HomepageQuotes /></Suspense>
        <StudioFAQ />
        <section id="contact" className="studio-section studio-container studio-split" aria-labelledby="contact-title">
          <div className="studio-section-intro" data-reveal>
            <p className="studio-label">Contact</p>
            <h2 id="contact-title">Tell us what you’re building.</h2>
            <p>Share your goal, budget, and timing. We’ll review your brief and reply by email with questions or a time to talk.</p>
            <a className="studio-text-link" href="mailto:hello@velnora.studio">hello@velnora.studio</a>
          </div>
          <div data-reveal><StudioInquiry /></div>
        </section>
      </main>
      <StudioFooter />
      <ServiceShortcut />
    </HomeMotion>
  );
}
