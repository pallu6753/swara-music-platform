import { useId } from "react";

// Swara logomark: acoustic wave + melodic swara curve in electric coral-to-indigo gradient.
export function Logo({ size = 32, showText = false }: { size?: number; showText?: boolean }) {
  const gradId = useId();

  return (
    <div className="flex items-center gap-2.5">
      <div
        className="relative flex shrink-0 items-center justify-center"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF5A5F" />
              <stop offset="55%" stopColor="#EC4899" />
              <stop offset="100%" stopColor="#4F46E5" />
            </linearGradient>
          </defs>
          {/* Rounded studio badge */}
          <rect x="3" y="3" width="42" height="42" rx="13" fill={`url(#${gradId})`} />
          {/* Subtle inner harmonic ring */}
          <circle
            cx="24"
            cy="24"
            r="15.5"
            fill="none"
            stroke="white"
            strokeOpacity="0.22"
            strokeWidth="1.25"
          />
          {/* Harmonic equalizer bars + melodic note */}
          <rect x="13" y="21" width="3.2" height="10" rx="1.6" fill="white" fillOpacity="0.88" />
          <rect x="19" y="15" width="3.2" height="18" rx="1.6" fill="white" />
          <path
            d="M27.5 13.5V29.2C27.5 31.85 25.4 33.8 22.8 33.8C20.55 33.8 18.8 32.25 18.8 30.2C18.8 28.15 20.55 26.6 22.8 26.6C23.75 26.6 24.55 26.85 25.1 27.25V13.5C25.1 12.6 25.85 11.9 26.75 12.1L34.4 13.8C35.25 14 35.8 14.75 35.8 15.6V18.8C35.8 19.6 35.05 20.15 34.25 19.95L27.5 18.35Z"
            fill="white"
          />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-lg font-bold tracking-tight text-foreground">
            Swara
          </span>
          <span className="text-[10px] font-medium tracking-wide text-muted-foreground">
            Music Studio
          </span>
        </div>
      )}
    </div>
  );
}
