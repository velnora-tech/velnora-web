import type { Metadata } from 'next';
import HomeHeader from '@/components/home/HomeHeader';
import HomeMotion from '@/components/home/HomeMotion';
import { QuoteCards } from '@/components/home/PublishedStudioWork';
import { StudioFooter } from '@/components/home/StudioContent';
import { websiteProfilesApi } from '@/lib/api';
import '../studio-home.css';

export const metadata: Metadata = { title: 'Client quotes | VELNORA', description: 'Feedback shared by VELNORA clients.' };

export default async function ClientQuotesPage() {
  const profiles = await websiteProfilesApi.list().catch(() => null);
  const quotes = profiles?.filter((item) => item.kind === 'testimonial' && item.published);
  return <HomeMotion>
    <HomeHeader homePath="/" />
    <main className="studio-section studio-container">
      <h1 className="studio-public-title">From our clients.</h1>
      {quotes?.length ? <QuoteCards items={quotes} /> : <p className="studio-public-more">{quotes ? 'Client quotes will appear here once published.' : 'Client quotes are temporarily unavailable.'}</p>}
    </main>
    <StudioFooter homePath="/" />
  </HomeMotion>;
}
