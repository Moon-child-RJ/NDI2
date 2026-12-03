import type { OnboardingIllustration } from '../../data/onboardingData';

/* Illustrations vectorielles des gabarits Brandak (onboarding, etats vides).
   Remplacables par les exports du kit Brandak deposes dans public/brandak/. */

export function OnboardingArt({ kind }: { kind: OnboardingIllustration }) {
  switch (kind) {
    case 'time-travel':
      return (
        <svg viewBox="0 0 320 220" className="brandak-art" aria-hidden="true">
          <defs>
            <radialGradient id="tt-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0" stopColor="#5ee7ff" stopOpacity="0.55" />
              <stop offset="1" stopColor="#5ee7ff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="160" cy="110" r="100" fill="url(#tt-glow)" />
          {[80, 62, 44].map((r, i) => (
            <circle
              key={r}
              cx="160"
              cy="110"
              r={r}
              fill="none"
              stroke={i === 1 ? '#d8b46a' : '#5ee7ff'}
              strokeWidth="2"
              strokeDasharray={i === 0 ? '4 8' : i === 1 ? '30 10' : '2 6'}
              className={`brandak-art__ring brandak-art__ring--${i}`}
            />
          ))}
          <text x="160" y="104" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="34" fontWeight="700" fill="#f3ecdd">
            2046
          </text>
          <path d="M136 120 h48" stroke="#d8b46a" strokeWidth="2" />
          <text x="160" y="140" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="12" fill="#5ee7ff">
            {'<< 2026'}
          </text>
          {[...Array(14)].map((_, i) => (
            <circle key={i} cx={30 + ((i * 23) % 260)} cy={20 + ((i * 47) % 180)} r={i % 3 === 0 ? 2 : 1.2} fill="#f3ecdd" opacity="0.6" />
          ))}
        </svg>
      );
    case 'museum':
      return (
        <svg viewBox="0 0 320 220" className="brandak-art" aria-hidden="true">
          <path d="M40 80 L160 24 L280 80 Z" fill="#1a1f33" stroke="#d8b46a" strokeWidth="2.5" />
          <text x="160" y="73" textAnchor="middle" fontFamily="Cormorant Garamond, serif" fontSize="11" fill="#d8b46a" letterSpacing="2">
            CHRONO-MUSÉE
          </text>
          <rect x="48" y="80" width="224" height="10" fill="#d8b46a" opacity="0.8" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${62 + i * 42} 96)`}>
              <rect width="14" height="86" fill="#232a44" />
              <rect x="-3" width="20" height="5" fill="#d8b46a" opacity="0.6" />
            </g>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M${82 + i * 42} 182 v-48 a12 12 0 0 1 24 0 v48 Z`} fill={i === 1 ? '#5ee7ff' : '#0b0d14'} opacity={i === 1 ? 0.6 : 1} stroke="#d8b46a" strokeWidth="1" />
          ))}
          <rect x="36" y="182" width="248" height="10" fill="#d8b46a" />
          <rect x="24" y="192" width="272" height="8" fill="#b8975a" />
        </svg>
      );
    case 'memory':
      return (
        <svg viewBox="0 0 320 220" className="brandak-art" aria-hidden="true">
          <path d="M110 150 q-50 -10 -40 -60 q10 -50 70 -50 q30 -20 60 0 q60 0 60 50 q10 50 -40 60 Z" fill="#1a1f33" stroke="#a77bff" strokeWidth="2" />
          {[...Array(18)].map((_, i) => {
            const x = 90 + ((i * 37) % 150);
            const y = 60 + ((i * 29) % 80);
            return (
              <rect
                key={i}
                x={x}
                y={y}
                width="10"
                height="10"
                rx="2"
                fill={i % 4 === 0 ? '#ff2e88' : i % 3 === 0 ? '#5ee7ff' : '#d8b46a'}
                opacity={0.25 + (i % 5) * 0.15}
                className="brandak-art__pixel"
                style={{ animationDelay: `${i * 0.2}s` }}
              />
            );
          })}
          <rect x="70" y="176" width="180" height="12" rx="6" fill="#232a44" />
          <rect x="70" y="176" width="70" height="12" rx="6" fill="#d8b46a" />
          <text x="160" y="208" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#b9b2a3">
            LUCIDITÉ MÉMORIELLE 38%
          </text>
        </svg>
      );
    default:
      return null;
  }
}

export type EmptyArt = 'leaderboard' | 'notebook' | 'signal';

export function EmptyStateArt({ kind }: { kind: EmptyArt }) {
  return (
    <svg viewBox="0 0 160 110" width="160" height="110" aria-hidden="true">
      <ellipse cx="80" cy="100" rx="56" ry="6" fill="rgba(0,0,0,0.3)" />
      {kind === 'leaderboard' && (
        <g>
          <rect x="30" y="58" width="28" height="40" rx="3" fill="#232a44" stroke="#7e7a72" strokeDasharray="4 4" />
          <rect x="66" y="38" width="28" height="60" rx="3" fill="#232a44" stroke="#d8b46a" strokeDasharray="4 4" />
          <rect x="102" y="70" width="28" height="28" rx="3" fill="#232a44" stroke="#7e7a72" strokeDasharray="4 4" />
          <path d="M72 22 h16 v8 a8 8 0 0 1 -16 0 Z" fill="none" stroke="#d8b46a" strokeWidth="2" />
        </g>
      )}
      {kind === 'notebook' && (
        <g>
          <rect x="48" y="14" width="64" height="82" rx="6" fill="#1a1f33" stroke="#d8b46a" strokeWidth="2" />
          <path d="M60 34 h40 M60 48 h40 M60 62 h24" stroke="#7e7a72" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 5" />
          <circle cx="104" cy="80" r="14" fill="none" stroke="#5ee7ff" strokeWidth="2.5" />
          <path d="M114 90 l12 12" stroke="#5ee7ff" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === 'signal' && (
        <g fill="none" strokeWidth="3" strokeLinecap="round">
          <path d="M54 66 a36 36 0 0 1 52 0" stroke="#7e7a72" strokeDasharray="5 6" />
          <path d="M64 76 a22 22 0 0 1 32 0" stroke="#d8b46a" />
          <circle cx="80" cy="88" r="5" fill="#5ee7ff" stroke="none" />
        </g>
      )}
    </svg>
  );
}
