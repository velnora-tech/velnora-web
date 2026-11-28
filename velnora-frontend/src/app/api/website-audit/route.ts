import { createHmac, timingSafeEqual } from 'node:crypto';
import { isIP } from 'node:net';
import { formatVital, webVitals, type FieldReport } from '@/lib/auditVitals';
import { pageSpeedVisitors } from './pageSpeedVisitors';

export const runtime = 'nodejs';

const checks = [
  ['largest-contentful-paint', 'Main content load', 'The main content takes time to appear on mobile. Start with the largest image or block.', 'The main content appeared within Lighthouse’s target.'],
  ['color-contrast', 'Text contrast', 'Some text may be hard to read. Increase the contrast between text and its background.', 'Lighthouse found no contrast failures in the elements it could test.'],
  ['document-title', 'Search title', 'Add a clear, descriptive page title so people know what this page is about in search.', 'The page has a title that search engines can read.'],
  ['meta-description', 'Search description', 'Add a short page description to help explain what visitors can expect.', 'The page has a meta description.'],
  ['viewport', 'Mobile layout', 'Add a mobile viewport setting so the layout fits smaller screens.', 'The page has a mobile viewport setting.'],
] as const;

const keys = ['performance', 'accessibility', 'seo'] as const;
type Category = typeof keys[number];
type AuditReport = {
  url: string; scores: Record<Category, number | null>; mobileViewport: boolean | null;
  checks: { name: string; detail: string; passed: boolean }[];
  visitors?: FieldReport;
};
type Lighthouse = {
  categories?: Partial<Record<Category, { score: number | null }>>;
  audits?: Record<string, { score: number | null; scoreDisplayMode?: string }>;
  runtimeError?: unknown;
};

const rate = new Map<string, { count: number; until: number }>();
const minute = 60_000;

function allow(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  if (rate.size > 512) for (const [id, entry] of rate) if (entry.until <= now) rate.delete(id);
  const entry = rate.get(key);
  if (!entry || entry.until <= now) {
    if (rate.size >= 1024 && !entry) return false;
    rate.set(key, { count: 1, until: now + windowMs });
    return true;
  }
  return ++entry.count <= limit;
}

function website(value: unknown) {
  if (typeof value !== 'string' || value.length > 512) return null;
  try {
    const input = value.trim();
    const url = new URL(input.includes('://') ? input : `https://${input}`);
    const host = url.hostname.replace(/\.$/, '');
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port ||
        !host.includes('.') || isIP(host) || /\.(local|internal|localhost|test|invalid|example|onion|home|lan)$/.test(host)) return null;
    url.hash = '';
    // Only the public page address is sent to Google. Query parameters can contain private tokens.
    url.search = '';
    return url;
  } catch { return null; }
}

function signed(value: string, secret: string) {
  return createHmac('sha256', secret).update(value).digest('base64url');
}

function readReport(ticket: unknown, secret: string) {
  if (typeof ticket !== 'string' || ticket.length > 6500) return null;
  const [payload, signature, extra] = ticket.split('.');
  if (!payload || !signature || extra !== undefined) return null;
  const expected = Buffer.from(signed(payload, secret));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const { report, expires } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { report: AuditReport; expires: number };
    return expires > Date.now() ? { report, signature } : null;
  } catch { return null; }
}

const failure = (error: string, status: number) => Response.json({ error }, { status });

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin && origin !== process.env.AUDIT_PUBLIC_ORIGIN) {
    // Next can canonicalize the request URL to localhost behind a proxy or in dev.
    const host = request.headers.get('host');
    try {
      const caller = new URL(origin);
      if (!['https:', 'http:'].includes(caller.protocol) || caller.host !== host) {
        return failure('Use the audit form on the Velnora website.', 403);
      }
    } catch { return failure('Use the audit form on the Velnora website.', 403); }
  }
  if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json')) return failure('Invalid request.', 415);
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  let bytes = 0;
  if (!reader) return failure('Invalid request.', 400);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 12_000) { await reader.cancel(); return failure('Request is too large.', 413); }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
  } catch { return failure('Invalid request.', 400); }
  let body: { action?: unknown; url?: unknown; email?: unknown; ticket?: unknown };
  try {
    body = JSON.parse(raw);
    if (!body || typeof body !== 'object') return failure('Invalid request.', 400);
  } catch { return failure('Invalid request.', 400); }

  const ip = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim().slice(0, 80) || 'local';
  const secret = process.env.AUDIT_SIGNING_SECRET;
  const from = process.env.AUDIT_FROM_EMAIL;
  const resend = process.env.RESEND_API_KEY;

  if (body.action === 'email') {
    if (!secret || !from || !resend) return failure('Email delivery is unavailable. You can still view your audit here.', 503);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const signedReport = readReport(body.ticket, secret);
    if (!signedReport || email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return failure('Use a valid email and a recent audit.', 400);
    if (!allow('email:all', 25, minute) || !allow(`email:${ip}`, 5, minute) ||
        !allow(`email:to:${signed(email, secret)}`, 4, 60 * minute)) return failure('Too many requests. Try again later.', 429);
    const { report, signature } = signedReport;
    const full = new URL('https://pagespeed.web.dev/analysis');
    full.searchParams.set('url', report.url);
    full.searchParams.set('form_factor', 'mobile');
    const visitors = report.visitors;
    const text = [
      'Your VELNORA mobile UX report', report.url, '', 'Simulated mobile test',
      ...keys.map((key) => `${key.toUpperCase()}: ${report.scores[key] ?? 'Not available'}`), '',
      ...report.checks.map(({ name, detail }) => `${name}: ${detail}`), '',
      'Real mobile visitors',
      ...(visitors?.state === 'available' ? [
        `${visitors.scope === 'page' ? 'Page' : 'Site-wide'} · ${visitors.address} · 75th percentile`,
        ...webVitals.map((vital) => `${vital.title} (${vital.acronym}): ${formatVital(vital, visitors.values[vital.id])}`),
      ] : ['No published visitor metrics were included in this audit.']), '',
      `Open the full interactive report: ${full}`,
    ].join('\n');
    try {
      const sent = await fetch('https://api.resend.com/emails', {
        method: 'POST', signal: AbortSignal.timeout(12_000),
        headers: { Authorization: `Bearer ${resend}`, 'Content-Type': 'application/json', 'Idempotency-Key': `velnora-audit-${signed(signature + email, secret)}` },
        body: JSON.stringify({ from, to: [email], subject: 'Your VELNORA mobile UX report', text }),
      });
      if (sent.ok) return Response.json({ sent: true });
    } catch {}
    return failure('Could not send the report. Please try again.', 502);
  }

  if (body.action !== 'run') return failure('Invalid request.', 400);
  const url = website(body.url);
  if (!url) return failure('Enter a public website address, such as example.com.', 400);
  const apiKey = process.env.PAGESPEED_API_KEY;
  if (!apiKey) return failure('The live audit is temporarily unavailable.', 503);
  if (!allow('run:all', 20, minute) || !allow(`run:${ip}`, 4, minute)) return failure('Too many audits. Try again in a minute.', 429);

  const endpoint = new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
  endpoint.searchParams.set('url', url.href);
  endpoint.searchParams.set('key', apiKey);
  endpoint.searchParams.set('strategy', 'mobile');
  for (const key of keys) endpoint.searchParams.append('category', key);
  try {
    const upstream = await fetch(endpoint, { cache: 'no-store', signal: AbortSignal.timeout(50_000) });
    if (!upstream.ok) return failure(upstream.status === 429 ? 'Google’s audit quota is busy. Please try again later.' : 'Google could not audit this page. Check the URL and try again.', 502);
    const data = await upstream.json() as { lighthouseResult?: Lighthouse } & Parameters<typeof pageSpeedVisitors>[1];
    const { lighthouseResult } = data;
    if (!lighthouseResult || lighthouseResult.runtimeError) return failure('Google could not complete the audit for this page.', 502);
    const scores = Object.fromEntries(keys.map((key) => {
      const value = lighthouseResult.categories?.[key]?.score;
      return [key, typeof value === 'number' ? Math.round(value * 100) : null];
    })) as Record<Category, number | null>;
    const tested = checks.flatMap(([id, name, warning, pass]) => {
      const audit = lighthouseResult.audits?.[id];
      if (typeof audit?.score !== 'number' || audit.scoreDisplayMode === 'notApplicable') return [];
      const passed = audit.score >= .9;
      return [{ name, detail: passed ? pass : warning, passed }];
    }).sort((a, b) => Number(a.passed) - Number(b.passed));
    const viewport = lighthouseResult.audits?.viewport?.score;
    const report: AuditReport = {
      url: url.href,
      scores,
      mobileViewport: typeof viewport === 'number' ? viewport >= .9 : null,
      checks: tested,
      visitors: pageSpeedVisitors(url, data),
    };
    const payload = Buffer.from(JSON.stringify({ report, expires: Date.now() + 30 * minute })).toString('base64url');
    return Response.json({ report, ticket: secret && from && resend ? `${payload}.${signed(payload, secret)}` : null });
  } catch {
    return failure('The audit timed out or could not reach Google. Try again shortly.', 504);
  }
}
