import type { Metadata } from 'next';
import Link from 'next/link';
import HomeHeader from '@/components/home/HomeHeader';
import HomeMotion from '@/components/home/HomeMotion';
import { StudioFooter } from '@/components/home/StudioContent';
import { CaseStudyCards } from '@/components/home/PublishedStudioWork';
import { portfolioApi } from '@/lib/api';
import '../studio-home.css';

export const metadata: Metadata = { title: 'Case studies | VELNORA', description: 'Published project case studies from VELNORA.' };

export default async function CaseStudiesPage() {
  const response = await portfolioApi.list().catch(() => null);
  const studies = response?.filter((item) => item.published && !item.sample);
  return <HomeMotion>
    <HomeHeader homePath="/" />
    <main className="studio-section studio-container">
      <div className="studio-section-intro"><h1 className="studio-public-title">Case studies.</h1></div>
      {studies?.length ? <CaseStudyCards items={studies} /> : <p className="studio-public-more">{studies ? 'Case studies will appear here once published.' : 'Case studies are temporarily unavailable.'}</p>}
      <Link href="/#contact" className="studio-text-link studio-public-more">Discuss your project →</Link>
    </main>
    <StudioFooter homePath="/" />
  </HomeMotion>;
}
