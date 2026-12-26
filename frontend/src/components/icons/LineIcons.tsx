import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function LineIcon({ children, className = 'w-6 h-6', ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

const TINT = { fill: 'currentColor', fillOpacity: 0.16 };

export const HomeIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M4 10.6 10.7 4.7a2 2 0 0 1 2.6 0L20 10.6V18a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18z" {...TINT} />
    <path d="M9.5 16.2c1.5 1.1 3.5 1.1 5 0" />
  </LineIcon>
);

export const JournalIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="5" y="3.5" width="14.5" height="17" rx="3" {...TINT} />
    <path d="M9.5 8.5H15M9.5 12H15M9.5 15.5h3M3.5 8H6M3.5 12H6M3.5 16H6" />
  </LineIcon>
);

export const ChartIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="3.5" y="12" width="4.5" height="8.5" rx="2" />
    <rect x="9.75" y="3.5" width="4.5" height="17" rx="2" {...TINT} />
    <rect x="16" y="8.5" width="4.5" height="12" rx="2" />
  </LineIcon>
);

export const DumbbellIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="5" y="6" width="4" height="12" rx="1.8" {...TINT} />
    <rect x="15" y="6" width="4" height="12" rx="1.8" {...TINT} />
    <path d="M9 12h6M2.5 10v4M21.5 10v4" />
  </LineIcon>
);

export const PlusIcon = (props: IconProps) => (
  <LineIcon strokeWidth={2.4} {...props}>
    <path d="M12 5v14M5 12h14" />
  </LineIcon>
);

export const CameraIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M3 10a3 3 0 0 1 3-3h.8a2 2 0 0 0 1.7-.95l.6-1A2 2 0 0 1 10.8 4h2.4a2 2 0 0 1 1.7 1.05l.6 1a2 2 0 0 0 1.7.95h.8a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z" {...TINT} />
    <circle cx="12" cy="13" r="3.4" />
  </LineIcon>
);

export const SearchIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="10.8" cy="10.8" r="6.8" {...TINT} />
    <path d="m16 16 4.5 4.5" />
  </LineIcon>
);

export const BulbIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M12 3a6.5 6.5 0 0 0-4 11.6c.8.7 1.2 1.5 1.2 2.4h5.6c0-.9.4-1.7 1.2-2.4A6.5 6.5 0 0 0 12 3z" {...TINT} />
    <path d="M9.8 20.5h4.4M12 17v-4.5l-1.8-1.6M12 12.5l1.8-1.6" />
  </LineIcon>
);

export const CalendarIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="3.5" />
    <path d="M3.5 9.8V8.5A3.5 3.5 0 0 1 7 5h10a3.5 3.5 0 0 1 3.5 3.5v1.3z" {...TINT} />
    <path d="M8 3v3.5M16 3v3.5M8 13.8h.01M12 13.8h.01M16 13.8h.01M8 17h.01M12 17h.01" />
  </LineIcon>
);

export const PencilIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="m4 20 .9-4L15.6 5.3a2.2 2.2 0 0 1 3.1 3.1L8 19.1z" {...TINT} />
    <path d="m13.6 7.3 3.1 3.1" />
  </LineIcon>
);

export const CheckIcon = (props: IconProps) => (
  <LineIcon strokeWidth={3} {...props}>
    <path d="m5.5 12.5 4.2 4.2 8.8-9.4" />
  </LineIcon>
);

export const ChevronIcon = (props: IconProps) => (
  <LineIcon strokeWidth={2.2} {...props}>
    <path d="m9 5.5 6.5 6.5L9 18.5" />
  </LineIcon>
);

export const PlateIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="12.5" cy="12" r="6.5" {...TINT} />
    <circle cx="12.5" cy="12" r="3" />
    <path d="M3 4v4.5a1.5 1.5 0 0 0 3 0V4M4.5 10v10M21.5 4v16" />
  </LineIcon>
);

export const ScaleIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="3.5" y="4" width="17" height="16.5" rx="4" />
    <path d="M7.3 12.2a4.7 4.7 0 0 1 9.4 0z" {...TINT} />
    <path d="m12 12 1.7-2.3" />
  </LineIcon>
);

export const HouseTrainingIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M3.5 11 12 4l8.5 7v7a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 18z" {...TINT} />
    <path d="M9 12v5M15 12v5M9 14.5h6" />
  </LineIcon>
);

export const FullBodyIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="12" cy="4.8" r="2.1" {...TINT} />
    <path d="M12 9v5.5M5.5 7.5 12 9.6l6.5-2.1M12 14.5 8 21M12 14.5l4 6.5" />
  </LineIcon>
);

export const SquatIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="13" cy="4.8" r="2.1" {...TINT} />
    <path d="M12 8.5 8 14l6.5 1.2L13 20.5h3M12 8.5l1.5 2.6 5-.6" />
  </LineIcon>
);

export const PushUpIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="19" cy="8.2" r="2" {...TINT} />
    <path d="M2.5 18 16 11.2V18M9 14.7l-1 3.3M2.5 20.5h19" />
  </LineIcon>
);

export const AbsIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M5.5 3.5c.6 3 .6 5.5 0 8.5-.5 2.8.2 6 2 8.500h9c1.8-2.5 2.5-5.7 2-8.5-.6-3-.6-5.5 0-8.5" {...TINT} />
    <path d="M12 5v13M8.5 8.500h7M8.5 12.300h7M9 16h6" />
  </LineIcon>
);

export const RecordIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="m5 12.5 7-7 7 7M5 19l7-7 7 7" />
  </LineIcon>
);

export const KettlebellIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M8.3 10.500a6 6 0 1 0 7.4 0z" {...TINT} />
    <path d="M8.3 10.5 7.5 6A2.5 2.5 0 0 1 10 3.200h4A2.5 2.5 0 0 1 16.5 6l-.8 4.5" />
  </LineIcon>
);

export const TargetIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.3" {...TINT} />
    <path d="M12 12h.01" strokeWidth={2.6} />
  </LineIcon>
);

export const FlameLineIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M12.5 3c.5 3.2 5.5 5.3 5.5 10.500a6 6 0 0 1-12 0c0-2.2 1-3.7 2.2-4.8.3 1.3.9 2 1.8 2.300C9.7 8 10.5 5 12.5 3z" {...TINT} />
  </LineIcon>
);

export const TrophyIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M7.5 4h9v5.500a4.5 4.5 0 0 1-9 0z" {...TINT} />
    <path d="M7.5 6H4.500c0 3 1.2 4.5 3.3 4.800M16.5 6h3c0 3-1.2 4.5-3.3 4.800M12 14v3.500M8.5 20.500h7" />
  </LineIcon>
);

export const PauseIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <rect x="6.5" y="5.5" width="3.6" height="13" rx="1.4" fill="currentColor" />
    <rect x="13.9" y="5.5" width="3.6" height="13" rx="1.4" fill="currentColor" />
  </LineIcon>
);

export const PlayIcon = (props: IconProps) => (
  <LineIcon {...props}>
    <path d="M8 6.2v11.6a1 1 0 0 0 1.5.86l9.6-5.8a1 1 0 0 0 0-1.72l-9.6-5.8A1 1 0 0 0 8 6.2z" fill="currentColor" />
  </LineIcon>
);
