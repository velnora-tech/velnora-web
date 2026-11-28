'use client';

import React from 'react';

export interface VelnoraLogoProps {
  /**
   * 'icon': Emblem only (V + orbit swoosh + 4-point star)
   * 'wordmark': Stylized typography only (VELNORA™ with cyan E & open A)
   * 'lockup': Emblem + VELNORA™ side-by-side
   * 'full': Complete lockup with tagline rule (DATA-DRIVEN CREATIVITY.)
   */
  variant?: 'icon' | 'wordmark' | 'lockup' | 'full';
  /**
   * Standard sizing presets
   */
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'custom';
  /**
   * Additional Tailwind classes applied to the SVG container
   */
  className?: string;
  /**
   * Whether to include subtle hover sheen / micro-glow
   */
  interactive?: boolean;
}

export default function VelnoraLogo({
  variant = 'lockup',
  size = 'md',
  className = '',
  interactive = true,
}: VelnoraLogoProps) {
  // Height presets
  const sizeMap = {
    sm: variant === 'icon' ? 'w-7 h-7' : 'h-7',
    md: variant === 'icon' ? 'w-9 h-9' : 'h-9',
    lg: variant === 'icon' ? 'w-12 h-12' : 'h-12',
    xl: variant === 'icon' ? 'w-16 h-16' : 'h-16',
    '2xl': variant === 'icon' ? 'w-24 h-24' : 'h-24',
    custom: '',
  };

  const selectedSize = sizeMap[size] || sizeMap.md;

  // Variant 1: ICON ONLY
  if (variant === 'icon') {
    return (
      <svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`velnora-logo shrink-0 ${selectedSize} text-[#0A2A2F] dark:text-[#F7F9F8] transition-transform duration-300 ${className} ${
          interactive ? 'hover:scale-[1.03]' : ''
        }`}
        aria-label="VELNORA Logo"
        role="img"
      >
        <defs>
          <linearGradient id="vnIconGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00DFD8" stopOpacity="0.2" />
            <stop offset="30%" stopColor="#00DED7" />
            <stop offset="70%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#00F2FE" />
          </linearGradient>
          <filter id="vnIconGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* V Left Arm */}
        <polygon points="16,35 38,35 49,86 33,86" fill="currentColor" />

        {/* V Right Arm (merging into orbit) */}
        <polygon points="44,86 63,52 72,55 52,86" fill="currentColor" />

        {/* Planetary Orbit Swoosh */}
        <path
          d="M 10,76 C 12,83 23,88 37,87 C 52,85 67,73 78,57 C 86,43 89,29 88,21 C 86,19 82,23 75,31 C 65,45 53,59 39,69 C 26,77 17,77 10,76 Z"
          fill="url(#vnIconGrad)"
          filter="url(#vnIconGlow)"
        />

        {/* 4-Point Diamond Sparkle Star at (88, 21) */}
        <path
          d="M 88,9 Q 88,21 100,21 Q 88,21 88,33 Q 88,21 76,21 Q 88,21 88,9 Z"
          fill="#00F2FE"
          filter="url(#vnIconGlow)"
        />
      </svg>
    );
  }

  // Variant 2: WORDMARK ONLY
  if (variant === 'wordmark') {
    return (
      <svg
        viewBox="0 0 420 60"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`velnora-logo shrink-0 ${selectedSize} text-[#0A2A2F] dark:text-[#F7F9F8] ${className}`}
        aria-label="VELNORA"
        role="img"
      >
        <defs>
          <filter id="vnWmGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* V */}
        <polygon points="0,4 12,4 27,48 18,48" fill="currentColor" />
        <polygon points="18,48 27,48 44,4 32,4" fill="currentColor" />

        {/* E */}
        <polygon points="54,4 90,4 90,13 57,13" fill="currentColor" />
        <polygon points="50,21 88,21 88,30 54,30" fill="#00F2FE" filter="url(#vnWmGlow)" />
        <polygon points="54,39 92,39 92,48 54,48" fill="currentColor" />
        <polygon points="54,4 64,4 64,48 54,48" fill="currentColor" />

        {/* L */}
        <polygon points="104,4 115,4 115,48 104,48" fill="currentColor" />
        <polygon points="104,39 140,39 140,48 104,48" fill="currentColor" />

        {/* N */}
        <polygon points="152,4 163,4 163,48 152,48" fill="currentColor" />
        <polygon points="156,4 166,4 196,48 185,48" fill="currentColor" />
        <polygon points="189,4 200,4 200,48 189,48" fill="currentColor" />

        {/* O */}
        <path
          d="M 230,4 C 246,4 256,13 256,26 C 256,39 246,48 230,48 C 214,48 204,39 204,26 C 204,13 214,4 230,4 Z M 230,13 C 220,13 215,19 215,26 C 215,33 220,39 230,39 C 240,39 245,33 245,26 C 245,19 240,13 230,13 Z"
          fill="currentColor"
        />

        {/* R */}
        <polygon points="268,4 279,4 279,48 268,48" fill="currentColor" />
        <path
          d="M 279,4 L 302,4 C 314,4 321,10 321,19 C 321,28 314,33 302,33 L 279,33 Z M 279,12 L 299,12 C 306,12 310,14 310,19 C 310,23 306,25 299,25 L 279,25 Z"
          fill="currentColor"
        />
        <polygon points="296,30 307,30 324,48 312,48" fill="currentColor" />

        {/* A (Signature Open Apex Chevron) */}
        <polygon points="352,4 362,4 340,48 329,48" fill="currentColor" />
        <polygon points="352,4 362,4 384,48 373,48" fill="currentColor" />

        {/* TM */}
        <text x="390" y="12" fill="currentColor" fontFamily="'Inter', sans-serif" fontSize="9" fontWeight="800">
          TM
        </text>
      </svg>
    );
  }

  // Variant 3: LOCKUP (Emblem + VELNORA™)
  if (variant === 'lockup') {
    return (
      <svg
        viewBox="0 0 540 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`velnora-logo shrink-0 ${selectedSize} text-[#0A2A2F] dark:text-[#F7F9F8] transition-transform duration-300 ${className} ${
          interactive ? 'group-hover:scale-[1.02]' : ''
        }`}
        aria-label="VELNORA"
        role="img"
      >
        <defs>
          <linearGradient id="vnLockupGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00DFD8" stopOpacity="0.2" />
            <stop offset="30%" stopColor="#00DED7" />
            <stop offset="70%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#00F2FE" />
          </linearGradient>
          <filter id="vnLockupGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Emblem on Left */}
        <g transform="translate(0, 0)">
          <polygon points="16,35 38,35 49,86 33,86" fill="currentColor" />
          <polygon points="44,86 63,52 72,55 52,86" fill="currentColor" />
          <path
            d="M 10,76 C 12,83 23,88 37,87 C 52,85 67,73 78,57 C 86,43 89,29 88,21 C 86,19 82,23 75,31 C 65,45 53,59 39,69 C 26,77 17,77 10,76 Z"
            fill="url(#vnLockupGrad)"
            filter="url(#vnLockupGlow)"
          />
          <path
            d="M 88,9 Q 88,21 100,21 Q 88,21 88,33 Q 88,21 76,21 Q 88,21 88,9 Z"
            fill="#00F2FE"
            filter="url(#vnLockupGlow)"
          />
        </g>

        {/* Wordmark on Right */}
        <g transform="translate(120, 24)">
          {/* V */}
          <polygon points="0,4 12,4 27,48 18,48" fill="currentColor" />
          <polygon points="18,48 27,48 44,4 32,4" fill="currentColor" />

          {/* E */}
          <polygon points="54,4 90,4 90,13 57,13" fill="currentColor" />
          <polygon points="50,21 88,21 88,30 54,30" fill="#00F2FE" filter="url(#vnLockupGlow)" />
          <polygon points="54,39 92,39 92,48 54,48" fill="currentColor" />
          <polygon points="54,4 64,4 64,48 54,48" fill="currentColor" />

          {/* L */}
          <polygon points="104,4 115,4 115,48 104,48" fill="currentColor" />
          <polygon points="104,39 140,39 140,48 104,48" fill="currentColor" />

          {/* N */}
          <polygon points="152,4 163,4 163,48 152,48" fill="currentColor" />
          <polygon points="156,4 166,4 196,48 185,48" fill="currentColor" />
          <polygon points="189,4 200,4 200,48 189,48" fill="currentColor" />

          {/* O */}
          <path
            d="M 230,4 C 246,4 256,13 256,26 C 256,39 246,48 230,48 C 214,48 204,39 204,26 C 204,13 214,4 230,4 Z M 230,13 C 220,13 215,19 215,26 C 215,33 220,39 230,39 C 240,39 245,33 245,26 C 245,19 240,13 230,13 Z"
            fill="currentColor"
          />

          {/* R */}
          <polygon points="268,4 279,4 279,48 268,48" fill="currentColor" />
          <path
            d="M 279,4 L 302,4 C 314,4 321,10 321,19 C 321,28 314,33 302,33 L 279,33 Z M 279,12 L 299,12 C 306,12 310,14 310,19 C 310,23 306,25 299,25 L 279,25 Z"
            fill="currentColor"
          />
          <polygon points="296,30 307,30 324,48 312,48" fill="currentColor" />

          {/* A (Open Apex Chevron) */}
          <polygon points="352,4 362,4 340,48 329,48" fill="currentColor" />
          <polygon points="352,4 362,4 384,48 373,48" fill="currentColor" />

          {/* TM */}
          <text x="390" y="12" fill="currentColor" fontFamily="'Inter', sans-serif" fontSize="9" fontWeight="800">
            TM
          </text>
        </g>
      </svg>
    );
  }

  // Variant 4: FULL LOCKUP (Emblem + Wordmark + Tagline Rule)
  return (
    <svg
      viewBox="0 0 560 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`velnora-logo shrink-0 ${selectedSize} text-[#0A2A2F] dark:text-[#F7F9F8] transition-transform duration-300 ${className} ${
        interactive ? 'group-hover:scale-[1.01]' : ''
      }`}
      aria-label="VELNORA - Data-Driven Creativity"
      role="img"
    >
      <defs>
        <linearGradient id="vnFullGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#00DFD8" stopOpacity="0.2" />
          <stop offset="30%" stopColor="#00DED7" />
          <stop offset="70%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#00F2FE" />
        </linearGradient>
        <filter id="vnFullGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feComposite in="SourceGraphic" in2="blur" operator="over" />
        </filter>
      </defs>

      {/* Emblem on Left */}
      <g transform="translate(10, 10)">
        <polygon points="16,34 38,34 49,86 33,86" fill="currentColor" />
        <polygon points="44,86 63,52 72,55 52,86" fill="currentColor" />
        <path
          d="M 10,76 C 12,83 23,88 37,87 C 52,85 67,73 78,57 C 86,43 89,29 88,21 C 86,19 82,23 75,31 C 65,45 53,59 39,69 C 26,77 17,77 10,76 Z"
          fill="url(#vnFullGrad)"
          filter="url(#vnFullGlow)"
        />
        <path
          d="M 88,9 Q 88,21 100,21 Q 88,21 88,33 Q 88,21 76,21 Q 88,21 88,9 Z"
          fill="#00F2FE"
          filter="url(#vnFullGlow)"
        />
      </g>

      {/* Wordmark "VELNORA™" */}
      <g transform="translate(130, 32)">
        {/* V */}
        <polygon points="0,4 12,4 27,48 18,48" fill="currentColor" />
        <polygon points="18,48 27,48 44,4 32,4" fill="currentColor" />

        {/* E */}
        <polygon points="54,4 90,4 90,13 57,13" fill="currentColor" />
        <polygon points="50,21 88,21 88,30 54,30" fill="#00F2FE" filter="url(#vnFullGlow)" />
        <polygon points="54,39 92,39 92,48 54,48" fill="currentColor" />
        <polygon points="54,4 64,4 64,48 54,48" fill="currentColor" />

        {/* L */}
        <polygon points="104,4 115,4 115,48 104,48" fill="currentColor" />
        <polygon points="104,39 140,39 140,48 104,48" fill="currentColor" />

        {/* N */}
        <polygon points="152,4 163,4 163,48 152,48" fill="currentColor" />
        <polygon points="156,4 166,4 196,48 185,48" fill="currentColor" />
        <polygon points="189,4 200,4 200,48 189,48" fill="currentColor" />

        {/* O */}
        <path
          d="M 230,4 C 246,4 256,13 256,26 C 256,39 246,48 230,48 C 214,48 204,39 204,26 C 204,13 214,4 230,4 Z M 230,13 C 220,13 215,19 215,26 C 215,33 220,39 230,39 C 240,39 245,33 245,26 C 245,19 240,13 230,13 Z"
          fill="currentColor"
        />

        {/* R */}
        <polygon points="268,4 279,4 279,48 268,48" fill="currentColor" />
        <path
          d="M 279,4 L 302,4 C 314,4 321,10 321,19 C 321,28 314,33 302,33 L 279,33 Z M 279,12 L 299,12 C 306,12 310,14 310,19 C 310,23 306,25 299,25 L 279,25 Z"
          fill="currentColor"
        />
        <polygon points="296,30 307,30 324,48 312,48" fill="currentColor" />

        {/* A (Open Apex Chevron) */}
        <polygon points="352,4 362,4 340,48 329,48" fill="currentColor" />
        <polygon points="352,4 362,4 384,48 373,48" fill="currentColor" />

        {/* TM */}
        <text x="390" y="12" fill="currentColor" fontFamily="'Inter', sans-serif" fontSize="9" fontWeight="800">
          TM
        </text>
      </g>

      {/* Tagline Rule Line */}
      <g transform="translate(130, 98)">
        <line x1="0" y1="9" x2="44" y2="9" stroke="#14B8A6" strokeWidth="1.5" strokeLinecap="round" />
        <text
          x="56"
          y="12"
          fill="#45615D"
          className="dark:fill-[#DCEDE9]"
          fontFamily="'Inter', sans-serif"
          fontSize="10.5"
          fontWeight="700"
          letterSpacing="0.28em"
        >
          DATA-DRIVEN CREATIVITY.
        </text>
        <line x1="334" y1="9" x2="384" y2="9" stroke="#14B8A6" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    </svg>
  );
}
