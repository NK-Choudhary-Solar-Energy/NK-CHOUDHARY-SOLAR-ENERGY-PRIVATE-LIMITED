import { useState } from 'react';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTone?: 'forest' | 'amber' | 'slate';
  fallbackLabel?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackTone = 'slate',
  fallbackLabel = 'Solar Installation',
}: ResilientImageProps) {
  const [failed, setFailed] = useState(false);

  const bgGradient =
    fallbackTone === 'amber'
      ? 'from-[#f6eadb] via-[#edf2f6] to-[#dde6ef]'
      : fallbackTone === 'forest'
        ? 'from-[#e6f0ee] via-[#edf3f6] to-[#dce6ee]'
        : 'from-[#e8eef3] via-[#f1f5f9] to-[#dce6ef]';

  if (failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br ${bgGradient} flex items-center justify-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg viewBox="0 0 400 260" className="w-full h-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id={`sunGlow-${fallbackTone}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d9822b" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#d9822b" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle cx="315" cy="60" r="76" fill={`url(#sunGlow-${fallbackTone})`} />
          <circle cx="315" cy="60" r="20" fill="#e6a152" fillOpacity="0.82" />
          <g transform="translate(55, 118) skewX(-22)">
            <rect x="0" y="0" width="290" height="96" rx="6" fill="#2c4157" stroke="#ffffff" strokeWidth="1.5" strokeOpacity="0.65" />
            {[1, 2, 3, 4, 5].map((col) => (
              <line key={`v-${col}`} x1={col * 48.3} y1="0" x2={col * 48.3} y2="96" stroke="#c8d8e6" strokeOpacity="0.35" strokeWidth="1" />
            ))}
            {[1, 2].map((row) => (
              <line key={`h-${row}`} x1="0" y1={row * 32} x2="290" y2={row * 32} stroke="#c8d8e6" strokeOpacity="0.35" strokeWidth="1" />
            ))}
          </g>
          <line x1="20" y1="226" x2="380" y2="226" stroke="#243447" strokeOpacity="0.14" strokeWidth="1.5" />
          <text x="24" y="246" fill="#475569" fontSize="11" fontFamily="DM Sans, sans-serif">
            {fallbackLabel}
          </text>
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
