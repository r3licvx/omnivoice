export function AmbientBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#08090C]"
    >
      {/* Outer Fine Grid — visible on the sides, masked out in the center for low center density */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.055) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.055) 1px, transparent 1px)
          `,
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(ellipse 56% 58% at 50% 50%, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.45) 52%, rgba(0,0,0,1) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 56% 58% at 50% 50%, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.45) 52%, rgba(0,0,0,1) 100%)',
        }}
      />

      {/* Wider Structural Macro Grid — subtle across the canvas */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px)
          `,
          backgroundSize: '144px 144px',
          maskImage:
            'radial-gradient(ellipse 65% 65% at 50% 50%, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.85) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 65% 65% at 50% 50%, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.85) 100%)',
        }}
      />

      {/* Soft top-edge vignette so header stays crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 55%, rgba(8, 9, 12, 0.55) 100%)',
        }}
      />
    </div>
  );
}
