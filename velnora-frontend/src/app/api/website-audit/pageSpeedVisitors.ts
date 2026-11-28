import type { FieldReport, VitalValues } from '@/lib/auditVitals';

type LoadingExperience = {
  id?: string;
  origin_fallback?: boolean;
  metrics?: Record<string, { percentile?: number }>;
};

type VisitorResponse = {
  loadingExperience?: LoadingExperience;
  originLoadingExperience?: LoadingExperience;
};

const metrics = [
  ['largest_contentful_paint', 'LARGEST_CONTENTFUL_PAINT_MS', 1],
  ['interaction_to_next_paint', 'INTERACTION_TO_NEXT_PAINT', 1],
  // PageSpeed reports CLS in hundredths. Web Vitals thresholds use the unitless score.
  ['cumulative_layout_shift', 'CUMULATIVE_LAYOUT_SHIFT_SCORE', 100],
] as const;

export function pageSpeedVisitors(url: URL, response: VisitorResponse): FieldReport {
  const candidates = [
    [response.loadingExperience?.origin_fallback ? 'site' : 'page', response.loadingExperience],
    ['site', response.originLoadingExperience],
  ] as const;

  for (const [scope, experience] of candidates) {
    const values: VitalValues = {};
    for (const [id, key, scale] of metrics) {
      const value = experience?.metrics?.[key]?.percentile;
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) values[id] = value / scale;
    }
    if (Object.keys(values).length) {
      return { state: 'available', scope, address: experience?.id || (scope === 'page' ? url.href : url.origin), values };
    }
  }
  return { state: 'no-data' };
}
