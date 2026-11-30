interface VoiceOrbProps {
  seed: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isPlaying?: boolean;
}

const ORB_PALETTES = [
  // Warm Copper / Terracotta (Viraj style in reference)
  'radial-gradient(circle at 30% 28%, #FDBA74 0%, #C2410C 48%, #431407 100%)',
  // Mint / Emerald Jade (Jessica style in reference)
  'radial-gradient(circle at 32% 28%, #A7F3D0 0%, #059669 50%, #064E3B 100%)',
  // Ocean Teal / Cyan (Lauren style in reference)
  'radial-gradient(circle at 28% 30%, #A5F3FC 0%, #0891B2 50%, #164E63 100%)',
  // Royal Indigo / Violet
  'radial-gradient(circle at 30% 28%, #C4B5FD 0%, #6366F1 50%, #1E1B4B 100%)',
  // Rose / Crimson Velvet
  'radial-gradient(circle at 30% 30%, #FECDD3 0%, #E11D48 52%, #4C0519 100%)',
  // Golden Amber / Sunburst
  'radial-gradient(circle at 30% 28%, #FDE68A 0%, #D97706 52%, #451A03 100%)',
  // Electric Sky / Sapphire
  'radial-gradient(circle at 30% 28%, #BAE6FD 0%, #2563EB 52%, #172554 100%)',
  // Orchid / Magenta
  'radial-gradient(circle at 30% 28%, #F5D0FE 0%, #9333EA 52%, #3B0764 100%)',
];

const SIZE_MAP = {
  xs: 'h-5 w-5',
  sm: 'h-7 w-7',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
} as const;

export function VoiceOrb({ seed, size = 'md', isPlaying = false }: VoiceOrbProps) {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const gradient = ORB_PALETTES[hash % ORB_PALETTES.length];

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 rounded-full shadow-inner ring-1 ring-white/15 transition-transform duration-200 ${
        SIZE_MAP[size]
      } ${isPlaying ? 'scale-105 ring-2 ring-white/50' : ''}`}
      style={{ background: gradient }}
    >
      {/* Subtle specular highlight for smooth 3D sphere depth */}
      <span
        className="pointer-events-none absolute inset-0 rounded-full opacity-40"
        style={{
          background:
            'radial-gradient(circle at 32% 24%, rgba(255,255,255,0.65) 0%, rgba(255,255,255,0) 55%)',
        }}
      />
    </span>
  );
}
