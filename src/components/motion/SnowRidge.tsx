/**
 * Заснеженный край у подножия первого экрана: волна цвета страницы и линия
 * инея по гребню — фото уходит в ночь страницы без шва (редизайн «Ночь в
 * горах», 02.12.2026). Цвет фона — как у --paper.
 */
export function SnowRidge({ className = "" }: { className?: string }) {
  const ridge = "M0 54 C120 30 230 36 350 48 S560 76 710 58 S950 18 1090 34 S1320 64 1440 44";
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-0 -bottom-px z-[2] h-[54px] w-full sm:h-[78px] ${className}`}
    >
      <defs>
        <linearGradient id="snow-ridge-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#22385a" />
          <stop offset="0.5" stopColor="#0b1424" />
        </linearGradient>
      </defs>
      <path d={`${ridge} V90 H0Z`} fill="url(#snow-ridge-fill)" />
      <path d={ridge} fill="none" stroke="rgba(238,243,250,0.6)" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
