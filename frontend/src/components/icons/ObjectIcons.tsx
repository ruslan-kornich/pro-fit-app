import { useId, type ComponentType, type SVGProps } from 'react';

interface ObjectIconProps {
  className?: string;
}

export function FlameObject({ className = 'w-12 h-12' }: ObjectIconProps) {
  const gradientId = useId();
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FF8A2B" />
          <stop offset="1" stopColor="#E8330C" />
        </linearGradient>
      </defs>
      <path
        d="M25.5 4c1.2 7.8 12.5 12 12.5 24.500C38 37 31.8 44 24 44S10 37.5 10 29c0-5.6 2.7-9.6 5.8-12.3.6 3.2 1.9 5 4 5.800C19 15.5 20.5 8.5 25.5 4z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M24.8 21.500c.6 4.3 6.2 6.3 6.2 12.4 0 4.2-3.1 7.3-7 7.300s-7-3-7-7.100c0-2.9 1.5-4.9 3.1-6.2.4 1.6 1.1 2.5 2.2 2.9-.3-3.4.5-7 2.5-9.300z"
        fill="#FFC24B"
      />
      <path d="M24.3 32.500c.4 2 2.7 2.9 2.7 5.300a3 3 0 0 1-6 0c0-2.2 1.6-3.2 3.3-5.300z" fill="#FFF3D1" />
    </svg>
  );
}

export function FishObject({ className = 'w-7 h-7' }: ObjectIconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M21 16c3-1.2 5.4-3.6 7.2-6.6.7 4.4.7 8.8 0 13.2-1.8-3-4.2-5.4-7.2-6.600z" fill="#6E9BFF" />
      <path d="M10.5 9.500c1.4-2.6 4-4 7.5-4-.6 1.9-.6 3.6 0 5.500z" fill="#6E9BFF" />
      <path d="M3 16c3-5.2 7-7.5 11.5-7.500S22.5 11 24.5 16c-2 5-5.5 7.5-10 7.500S6 21.2 3 16z" fill="#DCE7FF" />
      <path d="M12 9c2.2 4.5 2.2 9.5 0 14" stroke="#8FB1FF" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M16.5 13.500c.8 1.7.8 3.3 0 5M20 14.200c.5 1.2.5 2.4 0 3.6" stroke="#8FB1FF" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="8.2" cy="14.5" r="1.3" fill="#12357F" />
    </svg>
  );
}

export function AvocadoObject({ className = 'w-7 h-7' }: ObjectIconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 2.500c3.6 0 5 3.6 6.2 7.2 1.2 3.5 4.3 5.5 4.3 10.3 0 5.5-4.6 9.5-10.5 9.500S5.5 25.5 5.5 20c0-4.8 3.1-6.8 4.3-10.300C11 6.1 12.4 2.5 16 2.500z" fill="#0A5A30" />
      <path d="M16 4.700c2.3 0 3.3 2.9 4.3 5.9 1.2 3.7 4 5.6 4 9.5 0 4.2-3.6 7.2-8.3 7.200s-8.3-3-8.3-7.200c0-3.9 2.8-5.8 4-9.5 1-3 2-5.9 4.3-5.900z" fill="#D8F0A0" />
      <circle cx="16" cy="19.7" r="4.7" fill="#8A4B22" />
      <path d="M13.5 18.300c.5-1.2 1.4-1.9 2.6-2" stroke="#D39A6B" strokeWidth="1.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

const GRAIN_ROWS = [10, 15, 20];

export function WheatObject({ className = 'w-7 h-7' }: ObjectIconProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M16 9v21" stroke="#FFD58A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 1.500c2.4 2.3 2.4 5.2 0 7.5-2.4-2.3-2.4-5.2 0-7.500z" fill="#FFE9BF" />
      {GRAIN_ROWS.map((top) => (
        <g key={top}>
          <path d={`M15.3 ${top + 3}c-4 .4-6.5-1.7-7-6 4-.4 6.5 1.7 7 6z`} fill="#FFE9BF" />
          <path d={`M16.7 ${top + 3}c4 .4 6.5-1.7 7-6-4-.4-6.5 1.7-7 6z`} fill="#FFD58A" />
        </g>
      ))}
    </svg>
  );
}

const PENTAGON = 'M27.5 4.600a6 6 0 0 1 7 0l19 13.800a6 6 0 0 1 2.2 6.700l-7.3 22.400a6 6 0 0 1-5.7 4.100H19.300a6 6 0 0 1-5.7-4.100L6.3 25.100a6 6 0 0 1 2.2-6.700z';

interface MedalObjectProps extends ObjectIconProps {
  glyph: ComponentType<SVGProps<SVGSVGElement>>;
  isUnlocked?: boolean;
}

export function MedalObject({ glyph: Glyph, isUnlocked = true, className = 'w-14 h-14' }: MedalObjectProps) {
  const gradientId = useId();
  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`} aria-hidden="true">
      <svg viewBox="0 0 62 56" className="absolute inset-0 w-full h-full">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={isUnlocked ? '#FFE27A' : '#F1EFEA'} />
            <stop offset="1" stopColor={isUnlocked ? '#F3A90F' : '#DAD6CD'} />
          </linearGradient>
        </defs>
        <path d={PENTAGON} fill={`url(#${gradientId})`} />
        <path
          d={PENTAGON}
          transform="translate(31 29) scale(0.84) translate(-31 -29)"
          fill="none"
          stroke={isUnlocked ? '#FFF1BD' : '#FFFFFF'}
          strokeWidth="1.5"
        />
      </svg>
      <Glyph className={`relative w-[46%] h-[46%] ${isUnlocked ? 'text-[#7A4A00]' : 'text-surface-400'}`} />
    </span>
  );
}
