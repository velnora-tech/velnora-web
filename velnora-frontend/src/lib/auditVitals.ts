export const webVitals = [
  { id: 'largest_contentful_paint', title: 'Loading speed', acronym: 'LCP', good: 2500, poor: 4000 },
  { id: 'interaction_to_next_paint', title: 'Tap response', acronym: 'INP', good: 200, poor: 500 },
  { id: 'cumulative_layout_shift', title: 'Layout stability', acronym: 'CLS', good: 0.1, poor: 0.25 },
] as const;

export type WebVital = typeof webVitals[number];
export type VitalValues = Partial<Record<WebVital['id'], number>>;

export type FieldReport =
  | { state: 'no-data' }
  | {
    state: 'available';
    scope: 'page' | 'site';
    address: string;
    values: VitalValues;
  };

const decimal = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });

export function formatVital(vital: WebVital, value?: number) {
  if (value === undefined) return '—';
  if (vital.acronym === 'LCP') return decimal.format(value / 1000) + ' s';
  if (vital.acronym === 'INP') return decimal.format(value) + ' ms';
  return decimal.format(value);
}
