interface PosterArtworkProps {
  title: string;
  subtitle: string;
  year: string;
  imageUrl?: string;
  accentColor?: string;
  toneColor?: string;
  aspectClass?: string;
}

export function PosterArtwork({
  title,
  subtitle,
  year,
  imageUrl,
  accentColor = '#F2B705',
  toneColor = '#18181B',
  aspectClass = 'aspect-[4/3]',
}: PosterArtworkProps) {
  if (imageUrl) {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#131317]`}>
        <img
          src={imageUrl}
          alt={`${title} still`}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent ring-1 ring-inset ring-white/5"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full ${aspectClass} flex-col justify-between overflow-hidden p-5 ring-1 ring-inset ring-white/5`}
      style={{
        background: `radial-gradient(circle at 82% 18%, ${accentColor}26, transparent 58%), linear-gradient(155deg, ${toneColor} 0%, #09090B 100%)`,
      }}
    >
      {/* Subtle cinema reel watermark */}
      <svg
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
        className="pointer-events-none absolute -right-4 -top-4 h-28 w-28 opacity-[0.07]"
      >
        <circle cx="40" cy="40" r="34" stroke={accentColor} strokeWidth="4" />
        <circle cx="40" cy="40" r="22" stroke={accentColor} strokeWidth="2" />
        <circle cx="40" cy="14" r="3" fill={accentColor} />
        <circle cx="40" cy="66" r="3" fill={accentColor} />
        <circle cx="14" cy="40" r="3" fill={accentColor} />
        <circle cx="66" cy="40" r="3" fill={accentColor} />
      </svg>

      <div className="relative flex items-center justify-between text-xs font-mono tabular-nums text-zinc-400">
        <span>{year}</span>
        <span className="font-display text-[11px] font-semibold tracking-wider text-zinc-500">
          MYREEL
        </span>
      </div>

      <div className="relative space-y-1.5">
        <div className="h-0.5 w-8 rounded-full" style={{ backgroundColor: accentColor }} />
        <p className="font-display text-xl font-semibold leading-tight tracking-tight text-zinc-100 line-clamp-2">
          {title}
        </p>
        <p className="text-xs text-zinc-400 truncate">{subtitle}</p>
      </div>
    </div>
  );
}
