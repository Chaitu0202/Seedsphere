import React from 'react';

interface SeedSphereLogoProps {
  size?: number;
  showWordmark?: boolean;
  onClick?: () => void;
}

// Approved SeedSphere dot-matrix spherical emblem matching the attached brand identity
const DOTS: Array<{ x: number; y: number; r: number; c: string }> = [
  // Outer and inner concentric seed-dot rings in #76B943, #173B2B, and #263C91
  { x: 24, y: 5, r: 1.5, c: '#76B943' },
  { x: 31, y: 6.5, r: 1.4, c: '#3E8E2E' },
  { x: 37, y: 10, r: 1.5, c: '#76B943' },
  { x: 41.5, y: 15.5, r: 1.4, c: '#263C91' },
  { x: 43, y: 22.5, r: 1.6, c: '#76B943' },
  { x: 41.5, y: 30, r: 1.5, c: '#263C91' },
  { x: 37.5, y: 36, r: 1.4, c: '#173B2B' },
  { x: 31.5, y: 40.5, r: 1.5, c: '#76B943' },
  { x: 24, y: 42.5, r: 1.5, c: '#263C91' },
  { x: 16.5, y: 40.5, r: 1.4, c: '#76B943' },
  { x: 10.5, y: 36.5, r: 1.5, c: '#263C91' },
  { x: 6.5, y: 30.5, r: 1.4, c: '#3E8E2E' },
  { x: 5, y: 23.5, r: 1.5, c: '#76B943' },
  { x: 6.8, y: 16.5, r: 1.4, c: '#173B2B' },
  { x: 11, y: 10.5, r: 1.5, c: '#76B943' },
  { x: 17, y: 6.8, r: 1.4, c: '#263C91' },

  // Second ring
  { x: 24, y: 10, r: 1.4, c: '#173B2B' },
  { x: 30, y: 11.5, r: 1.5, c: '#76B943' },
  { x: 35, y: 15.5, r: 1.4, c: '#263C91' },
  { x: 37, y: 21.5, r: 1.5, c: '#3E8E2E' },
  { x: 35.5, y: 28, r: 1.5, c: '#76B943' },
  { x: 31, y: 33.5, r: 1.4, c: '#263C91' },
  { x: 24.5, y: 36, r: 1.6, c: '#76B943' },
  { x: 18, y: 34, r: 1.5, c: '#173B2B' },
  { x: 13, y: 29, r: 1.4, c: '#76B943' },
  { x: 11, y: 22.5, r: 1.6, c: '#263C91' },
  { x: 13, y: 16, r: 1.4, c: '#76B943' },
  { x: 18, y: 11.5, r: 1.5, c: '#3E8E2E' },

  // Inner core spiral
  { x: 24, y: 15.5, r: 1.5, c: '#76B943' },
  { x: 29, y: 17.5, r: 1.4, c: '#263C91' },
  { x: 31, y: 23, r: 1.5, c: '#76B943' },
  { x: 28.5, y: 28.5, r: 1.4, c: '#173B2B' },
  { x: 23.5, y: 30.5, r: 1.5, c: '#263C91' },
  { x: 18.5, y: 28, r: 1.4, c: '#76B943' },
  { x: 17, y: 22.5, r: 1.5, c: '#3E8E2E' },
  { x: 19, y: 17, r: 1.4, c: '#263C91' },
  { x: 24, y: 22.5, r: 1.7, c: '#173B2B' },
  { x: 27, y: 24.5, r: 1.2, c: '#76B943' },
  { x: 21.5, y: 24.5, r: 1.2, c: '#263C91' },
];

export const SeedSphereLogo: React.FC<SeedSphereLogoProps> = ({
  size = 40,
  showWordmark = true,
  onClick,
}) => {
  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {DOTS.map((d, idx) => (
          <circle key={idx} cx={d.x} cy={d.y} r={d.r} fill={d.c} />
        ))}
      </svg>
      {showWordmark && (
        <span className="font-display text-[19px] font-semibold tracking-tight text-[#152A21] whitespace-nowrap">
          SeedSphere
        </span>
      )}
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#173B2B] rounded-xl"
        aria-label="Go to SeedSphere Home"
      >
        {content}
      </button>
    );
  }

  return content;
};
