'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Accessibility, ArrowUpRight, Check, CircleAlert, Gauge, LoaderCircle, Search, Smartphone } from 'lucide-react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import type { FieldReport } from '@/lib/auditVitals';
import AuditVisitorResults from './AuditVisitorResults';

const auditChecks = [
  { title: 'Performance', detail: 'How quickly the page loads', Icon: Gauge },
  { title: 'Accessibility', detail: 'Common barriers to using the page', Icon: Accessibility },
  { title: 'SEO', detail: 'Basic checks for search visibility', Icon: Search },
];

interface Report {
  url: string;
  scores: Record<'performance' | 'accessibility' | 'seo', number | null>;
  mobileViewport: boolean | null;
  checks: { name: string; detail: string; passed: boolean }[];
  visitors: FieldReport;
}

async function auditRequest<T>(body: object): Promise<T> {
  const response = await fetch('/api/website-audit', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Something went wrong. Please try again.');
  return result as T;
}

function pageSpeedLink(value: string) {
  try {
    const input = value.trim();
    const url = new URL(input.includes('://') ? input : `https://${input}`);
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.') || url.username || url.password) return null;
    url.hash = '';
    url.search = '';
    return `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(url.href)}&form_factor=mobile`;
  } catch { return null; }
}

export default function WebsiteAudit() {
  const section = useRef<HTMLElement>(null);
  const reducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] });
  const introY = useTransform(scrollYProgress, [0, .35, .65, 1], [14, 0, 0, -14]);
  const accentX = useTransform(scrollYProgress, [0, 1], ['-30%', '65%']);
  const [url, setUrl] = useState('');
  const [auditTarget, setAuditTarget] = useState('');
  const [email, setEmail] = useState('');
  const [result, setResult] = useState<{ report: Report; ticket: string | null }>();
  const [running, setRunning] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [mailError, setMailError] = useState('');
  async function run(address: string) {
    if (running || sending) return;
    setAuditTarget(address);
    setResult(undefined);
    setRunning(true);
    setError('');
    setMailError('');
    setSent(false);
    try { setResult(await auditRequest({ action: 'run', url: address })); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'The audit could not run.'); }
    finally { setRunning(false); }
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!result?.ticket || sending || sent) return;
    setMailError('');
    setSending(true);
    try { await auditRequest({ action: 'email', ticket: result.ticket, email }); setSent(true); }
    catch (failure) { setMailError(failure instanceof Error ? failure.message : 'Could not send the report.'); }
    finally { setSending(false); }
  }

  const report = result?.report;
  const findings = report
    ? [...report.checks.filter((check) => !check.passed), ...report.checks.filter((check) => check.passed)].slice(0, 3)
    : [];
  const score = report?.scores.performance;
  const fullReport = report ? pageSpeedLink(report.url) ?? undefined : undefined;
  const fallback = error ? pageSpeedLink(auditTarget) : null;
  return (
    <section ref={section} id="audit" className="studio-section studio-container" aria-labelledby="audit-title">
      <div className="studio-audit" data-reveal>
        <div className="studio-audit-light" aria-hidden="true"><motion.div style={reducedMotion ? undefined : { x: accentX }} /></div>
        <motion.div className="studio-section-intro studio-audit-intro" style={reducedMotion ? undefined : { y: introY }}>
          <p className="studio-label">Free website audit</p>
          <h2 id="audit-title">See what your site could <span>do better.</span></h2>
          <p>Enter a public URL to see how the page performs on mobile and get a short list of fixes to start with.</p>
        </motion.div>
        <div className="studio-audit-console">
          <div className="studio-audit-console-heading">
            <div><Smartphone size={18} aria-hidden="true" /><h3>Mobile UX report</h3></div>
            <span>Powered by Google PageSpeed Insights</span>
          </div>
          <form onSubmit={(event) => { event.preventDefault(); void run(url); }} className="studio-form">
            <label htmlFor="audit-url">Website address</label>
            <div className="studio-inline-form">
              <input id="audit-url" name="url" inputMode="url" autoComplete="url" placeholder="example.com" value={url} maxLength={512} required onChange={(event) => setUrl(event.target.value)} />
              <button className="studio-button" type="submit" disabled={running || sending}>{running ? 'Checking…' : 'Run audit'} <ArrowUpRight size={18} aria-hidden="true" /></button>
            </div>
            <p className="studio-audit-caption">See your results here without entering an email.</p>
          </form>
          {error && <div className="studio-audit-status">
            <p className="studio-form-feedback" role="alert">{error}</p>
            {fallback && <a className="studio-text-link" href={fallback} target="_blank" rel="noreferrer">Run this check on Google PageSpeed <ArrowUpRight size={16} aria-hidden="true" /></a>}
          </div>}
          {running && <div className="studio-audit-status studio-audit-running" role="status">
            <LoaderCircle size={22} className="studio-spinner" aria-hidden="true" />
            <div><strong>Checking your page</strong><p>Google PageSpeed can take up to a minute.</p></div>
          </div>}
          {!report && !running && !error && <ul className="studio-audit-checks" aria-label="What the mobile audit checks">
            {auditChecks.map(({ title, detail, Icon }) => <li key={title}>
              <Icon size={18} aria-hidden="true" /><div><strong>{title}</strong><p>{detail}</p></div>
            </li>)}
          </ul>}
          {report && <div className="studio-audit-result">
            <div role="status">
              <p className="studio-label">Report ready</p>
              <h4>{new URL(report.url).hostname}</h4>
              <p className="studio-audit-caption studio-field-address">{report.url}</p>
            </div>
            <div>
              <h4>Simulated mobile test</h4>
              <p className="studio-audit-caption">Lighthouse scores from a single test. The dial shows performance.</p>
            </div>
            <div className="studio-audit-scores">
              <div className="studio-score" role="img" aria-label={`Mobile performance score ${score == null ? 'unavailable' : score + ' out of 100'}`}>
                <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" pathLength="100" strokeDasharray="100" strokeDashoffset={100 - (score ?? 0)} /></svg>
                <strong>{score ?? '—'}</strong>
              </div>
              <dl>
                <div><dt>SEO</dt><dd>{report.scores.seo ?? '—'}</dd></div>
                <div><dt>Accessibility</dt><dd>{report.scores.accessibility ?? '—'}</dd></div>
                <div><dt>Mobile viewport</dt><dd>{report.mobileViewport == null ? 'Not returned' : report.mobileViewport ? 'Detected' : 'Needs attention'}</dd></div>
              </dl>
            </div>
            {findings.length > 0 && <div className="studio-audit-walkthrough">
              <h4>{findings.some(({ passed }) => !passed) ? 'What to fix first' : 'Checks that passed'}</h4>
              <ul className="studio-audit-findings">
                {findings.map(({ name, detail, passed }, index) => <li key={name}>
                  {passed ? <Check size={18} aria-hidden="true" /> : <CircleAlert size={18} aria-hidden="true" />}
                  <div><span className="studio-audit-finding-status">{passed ? 'Passed' : index === 0 ? 'Start here' : 'Needs attention'}</span><strong>{name}</strong><p>{detail}</p></div>
                </li>)}
              </ul>
            </div>}
            {report.checks.length === 0 && <p>Google did not return individual findings for this page.</p>}
            <AuditVisitorResults report={report.visitors} />
            <div className="studio-actions">
              {fullReport && <a className="studio-text-link" href={fullReport} target="_blank" rel="noreferrer">Open the full PageSpeed audit <ArrowUpRight size={16} aria-hidden="true" /></a>}
              <a className="studio-text-link" href="#contact">Book a call to discuss your audit <ArrowUpRight size={16} aria-hidden="true" /></a>
            </div>
            {result?.ticket && <form className="studio-form studio-audit-email" onSubmit={send}>
              <label htmlFor="audit-email">Email me the report</label>
              <div className="studio-inline-form">
                <input id="audit-email" type="email" autoComplete="email" required value={email} maxLength={254} placeholder="you@example.com" onChange={(event) => setEmail(event.target.value)} />
                <button type="submit" className="studio-button studio-button-outline" disabled={sending || sent}>{sending ? 'Sending…' : 'Send report'}</button>
              </div>
              {sent && <p role="status">Report sent. Check your inbox.</p>}
              {mailError && <p role="alert">{mailError}</p>}
            </form>}
          </div>}
        </div>
      </div>
    </section>
  );
}
