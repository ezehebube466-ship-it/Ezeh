interface MyReelLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function MyReelLogo({ size = 'md', showTagline = false }: MyReelLogoProps) {
  const iconDimensions =
    size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
  const textSize =
    size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${iconDimensions} shrink-0`}
      >
        <rect width="64" height="64" rx="14" fill="#131317" />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="12"
          stroke="#F2B705"
          strokeOpacity="0.3"
          strokeWidth="1.5"
        />
        <circle cx="32" cy="32" r="20" stroke="#F2B705" strokeWidth="2.5" />
        <circle
          cx="32"
          cy="32"
          r="15"
          stroke="#F2B705"
          strokeOpacity="0.3"
          strokeWidth="1"
        />
        <circle cx="32" cy="14" r="1.5" fill="#F2B705" />
        <circle cx="32" cy="50" r="1.5" fill="#F2B705" />
        <circle cx="14" cy="32" r="1.5" fill="#F2B705" />
        <circle cx="50" cy="32" r="1.5" fill="#F2B705" />
        <path d="M27.5 24L41 32L27.5 40V24Z" fill="#F2B705" />
      </svg>

      <span className="flex flex-col text-left leading-none">
        <span className={`font-display ${textSize} font-bold tracking-tight text-[#F4F4F5]`}>
          My<span className="text-[#F2B705]">Reel</span>
        </span>
        {showTagline && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400">
            Cinema &amp; TV
          </span>
        )}
      </span>
    </span>
  );
}
