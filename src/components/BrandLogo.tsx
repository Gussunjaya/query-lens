export interface BrandLogoProps {
  size?: number;
  className?: string;
}

/**
 * QueryLens bespoke geometric mark: an optical aperture viewfinder ring
 * framing three ascending analytical data bars with an emerald focal bar.
 */
export function BrandLogo({ size = 26, className }: BrandLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Rounded optical housing */}
      <rect
        x="1.5"
        y="1.5"
        width="29"
        height="29"
        rx="8"
        fill="var(--text-primary)"
      />
      {/* Corner aperture ticks */}
      <path
        d="M8.5 11.5V9.5C8.5 8.95 8.95 8.5 9.5 8.5H11.5M20.5 8.5H22.5C23.05 8.5 23.5 8.95 23.5 9.5V11.5M23.5 20.5V22.5C23.5 23.05 23.05 23.5 22.5 23.5H20.5M11.5 23.5H9.5C8.95 23.5 8.5 23.05 8.5 22.5V20.5"
        stroke="var(--bg-surface)"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      {/* Ascending data bars */}
      <rect x="10.25" y="17" width="3" height="5" rx="1" fill="var(--bg-surface)" opacity="0.65" />
      <rect x="14.5" y="13.5" width="3" height="8.5" rx="1" fill="var(--bg-surface)" opacity="0.9" />
      <rect x="18.75" y="9.5" width="3" height="12.5" rx="1" fill="#10b981" />
      {/* Focal lens glint */}
      <circle cx="20.25" cy="9.5" r="1.15" fill="#6ee7b7" />
    </svg>
  );
}
