'use client';

import { useEffect, useRef } from 'react';

interface TurnstileWidgetProps {
  siteKey?: string;
  action?: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: () => void;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'flexible';
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement | string,
        options: {
          sitekey: string;
          action?: string;
          theme?: string;
          size?: 'normal' | 'flexible' | 'compact';
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

let turnstileScript: Promise<void> | undefined;

function loadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  turnstileScript ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      turnstileScript = undefined;
      reject(new Error('Turnstile script could not load'));
    };
    document.head.append(script);
  });
  return turnstileScript;
}

export default function TurnstileWidget({
  siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '0x4AAAAAAEV2umQMCvvacPuJ',
  action = 'submit',
  onVerify,
  onExpire,
  onError,
  theme = 'auto',
  size = 'normal',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onVerifyRef.current = onVerify;
    onExpireRef.current = onExpire;
    onErrorRef.current = onError;
  }, [onVerify, onExpire, onError]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let active = true;
    let id: string | undefined;

    loadTurnstile().then(() => {
      if (!active) return;
      const turnstile = window.turnstile;
      if (!turnstile) {
        onErrorRef.current?.();
        return;
      }
      id = turnstile.render(container, {
        sitekey: siteKey,
        action,
        theme,
        size: size === 'flexible' && container.clientWidth < 300 ? 'compact' : size,
        callback: (token) => { if (active) onVerifyRef.current(token); },
        'expired-callback': () => { if (active) onExpireRef.current?.(); },
        'error-callback': () => { if (active) onErrorRef.current?.(); },
      });
    }).catch(() => {
      if (active) onErrorRef.current?.();
    });

    return () => {
      active = false;
      if (id !== undefined) window.turnstile?.remove(id);
    };
  }, [siteKey, action, theme, size]);

  return <div ref={containerRef} className="cf-turnstile-container my-2 min-h-[65px] flex justify-center items-center" />;
}
