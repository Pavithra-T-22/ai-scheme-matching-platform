import { useId } from 'react';

export default function Logo({ variant = 'dark', className = '' }) {
  const gradientId = `logo-gradient-${useId().replace(/:/g, '')}`;

  return (
    <span className={`logo logo--${variant} ${className}`.trim()}>
      <svg
        className="logo__mark"
        viewBox="0 0 44 44"
        role="img"
        aria-label="StartupGrowth"
      >
        <defs>
          <linearGradient
            id={gradientId}
            x1="6"
            y1="4"
            x2="38"
            y2="40"
            gradientUnits="userSpaceOnUse"
          >
            <stop stopColor="#B76E79" />
            <stop offset="1" stopColor="#722F37" />
          </linearGradient>
        </defs>
        <rect width="44" height="44" rx="13" fill={`url(#${gradientId})`} />
        <path
          d="M10 31.5 L18.5 23.5 L24 27 L33.5 15.5"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M26.5 15.5 H33.5 V22.5"
          fill="none"
          stroke="#F8F1E7"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 35.5 H34"
          fill="none"
          stroke="#F0D5D9"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      <span className="logo__word" aria-hidden="true">
        Startup<span>Growth</span>
      </span>
    </span>
  );
}
