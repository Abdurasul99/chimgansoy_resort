/**
 * Мерцающие звёздочки в небе первого экрана («Ночь в горах», 02.12.2026).
 * Позиции и такт фиксированы — без случайностей при рендере; только CSS
 * (прозрачность и масштаб), на телефоне половина из них скрыта.
 */
const STARS: [x: number, y: number, size: number, delay: number, dur: number][] = [
  [8, 14, 10, 0, 2.8],
  [22, 7, 7, 1.2, 3.4],
  [37, 18, 12, 0.6, 2.6],
  [52, 9, 8, 2.1, 3.1],
  [66, 16, 11, 0.3, 2.9],
  [79, 6, 7, 1.7, 3.6],
  [91, 20, 9, 0.9, 2.7],
  [15, 30, 6, 2.4, 3.3],
  [45, 28, 7, 1.4, 3.8],
  [72, 31, 6, 0.2, 3.0],
  [86, 34, 8, 2.8, 2.5],
  [30, 4, 6, 1.9, 3.2],
];

export function NightSparkles() {
  return (
    <div aria-hidden="true" className="night-sparkles">
      {STARS.map(([x, y, s, d, t], i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${d}s`, animationDuration: `${t}s` }}
        >
          <path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" />
        </svg>
      ))}
    </div>
  );
}
