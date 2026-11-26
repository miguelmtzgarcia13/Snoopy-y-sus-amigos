import React from 'react';
import { MedalTier } from '../game/achievements';

interface MedalBadgeProps {
  tier: MedalTier;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const TIER_STYLES: Record<
  MedalTier,
  { rim: string; face: string; shine: string; ribbon: string; ribbonDark: string }
> = {
  bronce: {
    rim: '#9A3412',
    face: '#EA580C',
    shine: '#FDBA74',
    ribbon: '#D93829',
    ribbonDark: '#991B1B',
  },
  plata: {
    rim: '#475569',
    face: '#CBD5E1',
    shine: '#F8FAFC',
    ribbon: '#2563EB',
    ribbonDark: '#1E40AF',
  },
  oro: {
    rim: '#B45309',
    face: '#FACC15',
    shine: '#FEF9C3',
    ribbon: '#D93829',
    ribbonDark: '#991B1B',
  },
};

export const MedalBadge: React.FC<MedalBadgeProps> = ({
  tier,
  unlocked,
  size = 'md',
}) => {
  const px = size === 'sm' ? 36 : size === 'lg' ? 52 : 44;
  const palette = unlocked
    ? TIER_STYLES[tier]
    : {
        rim: '#A8A29E',
        face: '#E7E5E4',
        shine: '#F5F5F4',
        ribbon: '#D6D3D1',
        ribbonDark: '#A8A29E',
      };

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      {/* Ribbon */}
      <rect x="7" y="1" width="4" height="7" fill={palette.ribbon} />
      <rect x="13" y="1" width="4" height="7" fill={palette.ribbonDark} />
      <rect x="6" y="1" width="12" height="1" fill="#1C1917" />
      <rect x="6" y="1" width="1" height="6" fill="#1C1917" />
      <rect x="17" y="1" width="1" height="6" fill="#1C1917" />

      {/* Outer Medal Ink Rim */}
      <rect x="6" y="7" width="12" height="14" fill="#1C1917" />
      <rect x="4" y="9" width="16" height="10" fill="#1C1917" />
      <rect x="5" y="8" width="14" height="12" fill="#1C1917" />

      {/* Inner Rim */}
      <rect x="6" y="8" width="12" height="12" fill={palette.rim} />
      <rect x="5" y="9" width="14" height="10" fill={palette.rim} />

      {/* Medal Face */}
      <rect x="7" y="9" width="10" height="10" fill={palette.face} />
      <rect x="6" y="10" width="12" height="8" fill={palette.face} />

      {/* Highlight Pixel */}
      <rect x="7" y="10" width="3" height="2" fill={palette.shine} />
      <rect x="7" y="12" width="1" height="2" fill={palette.shine} />

      {/* Center Star / Emblem */}
      <rect x="11" y="11" width="2" height="6" fill={unlocked ? palette.shine : '#A8A29E'} />
      <rect x="9" y="13" width="6" height="2" fill={unlocked ? palette.shine : '#A8A29E'} />
    </svg>
  );
};
