import React from 'react';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle
      cx="24"
      cy="24"
      r="21"
      stroke="url(#dptOrbit)"
      strokeWidth="2"
      strokeDasharray="96 18"
      strokeLinecap="round"
    />
    <circle cx="24" cy="24" r="15.5" stroke="#1B3A58" strokeWidth="1.5" />
    <path
      d="M24 10L31.5 23.5L24 37L16.5 23.5L24 10Z"
      fill="#0A1D32"
      stroke="#00BFFF"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path d="M24 10V23" stroke="#19C8FF" strokeWidth="1.75" strokeLinecap="round" />
    <circle cx="24" cy="24" r="2.75" fill="#00BFFF" />
    <circle cx="38" cy="12" r="2" fill="#19C8FF" />
    <defs>
      <linearGradient id="dptOrbit" x1="4" y1="6" x2="44" y2="42" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0878D1" />
        <stop offset="0.5" stopColor="#00BFFF" />
        <stop offset="1" stopColor="#19C8FF" />
      </linearGradient>
    </defs>
  </svg>
);
