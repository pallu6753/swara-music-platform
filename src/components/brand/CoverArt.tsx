// Warm editorial sleeve artwork fallback for avatars and unbacked covers.
import { Disc3 } from "lucide-react";

export function CoverArt({
  hue,
  size = 160,
  rounded = "rounded-2xl",
  showIcon = true,
}: {
  hue: number;
  size?: number;
  rounded?: string;
  showIcon?: boolean;
}) {
  const bg = `linear-gradient(150deg, oklch(0.66 0.12 ${hue}) 0%, oklch(0.46 0.12 ${(hue + 22) % 360}) 58%, oklch(0.28 0.08 ${(hue + 40) % 360}) 100%)`;
  return (
    <div
      className={`relative overflow-hidden border border-border/60 ${rounded} shadow-sm`}
      style={{ width: size, height: size, background: bg }}
    >
      {/* Subtle photographic vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 35% 25%, rgba(255,255,255,0.16) 0%, transparent 55%, rgba(0,0,0,0.28) 100%)",
        }}
      />
      {showIcon && (
        <div className="absolute bottom-2 right-2 opacity-75">
          <Disc3 className="h-4 w-4 text-white" />
        </div>
      )}
    </div>
  );
}
