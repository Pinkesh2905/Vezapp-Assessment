'use client';

import React from 'react';

interface BrandBackgroundProps {
  className?: string;
  showWatermark?: boolean;
}

export const BrandBackground: React.FC<BrandBackgroundProps> = ({
  className = '',
  showWatermark = true,
}) => {
  return (
    <div
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {/* Soft Top-Left Gradient Glow */}
      <div
        className="absolute w-[580px] h-[580px] -top-[360px] -left-[140px] rounded-full"
        style={{
          background: 'linear-gradient(145deg, rgba(16, 203, 195, 0.12), rgba(16, 203, 195, 0))',
          filter: 'blur(1px)',
        }}
      />

      {/* Top-Right Soft Circle */}
      <div
        className="absolute w-[500px] h-[500px] -top-[260px] -right-[220px] rounded-full border border-teal-500/10"
        style={{
          background: 'linear-gradient(145deg, rgba(31, 208, 201, 0.11), rgba(31, 208, 201, 0.01))',
        }}
      />

      {/* Bottom-Left Teal Glow */}
      <div
        className="absolute w-[420px] h-[420px] -left-[220px] -bottom-[280px] rounded-full opacity-80"
        style={{
          background: 'radial-gradient(circle at 70% 30%, rgba(16, 203, 195, 0.32), rgba(16, 203, 195, 0.05) 62%, transparent 63%)',
        }}
      />

      {/* Subtle Top Diagonal Wash */}
      <div
        className="absolute top-0 left-0 w-[580px] h-[260px]"
        style={{
          background: 'linear-gradient(135deg, rgba(17, 201, 193, 0.04), transparent 65%)',
          clipPath: 'polygon(0 0, 100% 0, 56% 100%, 0 100%)',
        }}
      />

      {/* Geometric Vezapp Watermark */}
      {showWatermark && (
        <div className="absolute -left-[60px] top-[200px] w-[320px] h-[320px] opacity-[0.055]">
          <svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <path
              d="M24 40H276L150 260L24 40Z"
              fill="none"
              stroke="#13c8c0"
              strokeWidth="26"
              strokeLinejoin="round"
            />
            <path
              d="M83 84H217L150 196L83 84Z"
              fill="none"
              stroke="#13c8c0"
              strokeWidth="22"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Top Right Dot Grid Pattern */}
      <div
        className="absolute w-[110px] h-[110px] top-[75px] right-[45px] opacity-65"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(13, 195, 190, 0.62) 2px, transparent 2.5px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Bottom Left Dot Grid Pattern */}
      <div
        className="absolute w-[95px] h-[95px] left-[35px] bottom-[55px] opacity-50"
        style={{
          backgroundImage: 'radial-gradient(circle, rgba(13, 195, 190, 0.62) 2px, transparent 2.5px)',
          backgroundSize: '22px 22px',
        }}
      />
    </div>
  );
};
