'use client';

import Link from 'next/link';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import VelnoraLogo from '@/components/VelnoraLogo';

const serviceLinks = [
  ['Create', '#services-create'],
  ['Market', '#services-market'],
  ['Grow', '#services-grow'],
  ['All services', '#services'],
];

const companyLinks = [
  ['About VELNORA', '#about'], ['Selected work', '#work'], ['Process', '#process'],
  ['Insights', '#blog'], ['FAQ', '#faq'], ['Contact', '#contact'],
];

export default function Footer({ onOpenSectionGuide }: { onOpenSectionGuide: () => void }) {
  const openStudio = () => window.dispatchEvent(new CustomEvent('velnora_open_studio_hub'));

  return (
    <footer className="agency-footer agency-panel">
      <div className="agency-container">
        <div className="agency-footer-grid" data-entrance="rule">
          <div>
            <a className="agency-brand" href="#home" aria-label="VELNORA home">
              <VelnoraLogo variant="full" size="lg" interactive={false} />
            </a>
            <p>A marketing and creative agency helping businesses build their digital presence and grow.</p>
            <a className="agency-text-link" href="mailto:hello@velnora.studio">hello@velnora.studio <ArrowUpRight size={15} aria-hidden="true" /></a>
          </div>
          <div>
            <h2 className="agency-label">Services</h2>
            <ul>{serviceLinks.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </div>
          <div>
            <h2 className="agency-label">Company</h2>
            <ul>{companyLinks.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
          </div>
          <div>
            <h2 className="agency-label">Client tools</h2>
            <ul>
              <li><Link href="/login">Client login</Link></li>
              <li><button type="button" onClick={openStudio}>Studio command center</button></li>
              <li><button type="button" onClick={onOpenSectionGuide}>Section guide</button></li>
            </ul>
          </div>
        </div>
        <div className="agency-footer-bottom">
          <p>© {new Date().getFullYear()} VELNORA. All rights reserved.</p>
          <a className="agency-text-link" href="#home">Back to top <ArrowUp size={15} aria-hidden="true" /></a>
        </div>
      </div>
    </footer>
  );
}
