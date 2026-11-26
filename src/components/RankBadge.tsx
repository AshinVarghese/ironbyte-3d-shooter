import React from 'react';
import { getRankFromRp } from '../../shared/protocol';
import type { RankTier } from '../../shared/protocol';

interface RankBadgeProps {
  tier: RankTier;
  size?: number;
}

const TIER_COLORS: Record<RankTier, { main: string; hi: string; dark: string }> = {
  BRONZE: { main: '#CD7F32', hi: '#F0B27A', dark: '#6E3F14' },
  SILVER: { main: '#CBD5E1', hi: '#F8FAFC', dark: '#475569' },
  GOLD: { main: '#F59E0B', hi: '#FDE68A', dark: '#92400E' },
  PLATINUM: { main: '#38BDF8', hi: '#BAE6FD', dark: '#0369A1' },
  DIAMOND: { main: '#818CF8', hi: '#E0E7FF', dark: '#3730A3' },
  ACE: { main: '#F43F5E', hi: '#FECDD3', dark: '#881337' },
};

export const RankBadge: React.FC<RankBadgeProps> = ({ tier, size = 24 }) => {
  const c = TIER_COLORS[tier] || TIER_COLORS.BRONZE;
  const chevrons =
    tier === 'BRONZE' ? 1 : tier === 'SILVER' ? 2 : tier === 'GOLD' ? 2 : tier === 'PLATINUM' ? 3 : 3;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-label={`${tier} rank insignia`}
      className="shrink-0"
    >
      {/* Pixel shield silhouette */}
      <rect x="3" y="1" width="10" height="1" fill={c.dark} />
      <rect x="2" y="2" width="12" height="8" fill={c.dark} />
      <rect x="3" y="10" width="10" height="2" fill={c.dark} />
      <rect x="5" y="12" width="6" height="2" fill={c.dark} />
      <rect x="7" y="14" width="2" height="1" fill={c.dark} />

      <rect x="3" y="2" width="10" height="8" fill={c.main} />
      <rect x="4" y="10" width="8" height="2" fill={c.main} />
      <rect x="6" y="12" width="4" height="2" fill={c.main} />

      {/* Top highlight edge */}
      <rect x="3" y="2" width="10" height="1" fill={c.hi} />

      {/* Tier chevrons / star */}
      {tier === 'ACE' || tier === 'DIAMOND' ? (
        <>
          <rect x="7" y="4" width="2" height="6" fill={c.hi} />
          <rect x="5" y="6" width="6" height="2" fill={c.hi} />
          <rect x="6" y="5" width="4" height="4" fill={c.dark} />
          <rect x="7" y="6" width="2" height="2" fill={c.hi} />
        </>
      ) : (
        Array.from({ length: chevrons }).map((_, idx) => {
          const y = 4 + idx * 3;
          return (
            <g key={idx}>
              <rect x="5" y={y} width="2" height="1" fill={c.dark} />
              <rect x="7" y={y + 1} width="2" height="1" fill={c.dark} />
              <rect x="9" y={y} width="2" height="1" fill={c.dark} />
            </g>
          );
        })
      )}
    </svg>
  );
};

export const RankProgressBar: React.FC<{ rp: number }> = ({ rp }) => {
  const info = getRankFromRp(rp);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-mono-tech text-[#C8C2B8]">
        <span className="flex items-center gap-2 font-semibold text-[#F2EFE9]">
          <RankBadge tier={info.tier} size={18} />
          {info.tier}
        </span>
        <span>
          {rp} / {info.nextRp} RP
        </span>
      </div>
      <div className="h-2 w-full bg-[#0D1015] border border-white/15 overflow-hidden">
        <div
          className="h-full transition-transform duration-300 origin-left"
          style={{
            width: `${Math.round(info.progress * 100)}%`,
            backgroundColor: info.color,
          }}
        />
      </div>
    </div>
  );
};
