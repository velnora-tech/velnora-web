'use client';
import { useEffect } from 'react';
import * as Sentry from '@sentry/react';

export default function BetterStackSentry() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      Sentry.init({
        dsn: 'https://4JbmQKsjfhGc97LnTGRgRUg7@s2646634.eu-central-1a.betterstackdata.com/2698043',
        integrations: [
          Sentry.browserTracingIntegration(),
        ],
        tracesSampleRate: 1.0,
        environment: process.env.NODE_ENV || 'production',
      });
    }
  }, []);

  return null;
}
