import type { EventArtKey } from "@/content/partners-events";

/**
 * Векторные иллюстрации зон, для которых ещё нет фото событий. Одна система:
 * ночные горы, тонкая линия, золото и бирюза. Появится съёмка — в
 * partners-events.ts у зоны вместо art указывается photo.
 */
const G = "#ffb938";
const T = "#7fd1c7";
const C = "#fbf1de";
const line = { fill: "none", stroke: C, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const SCENES: Record<EventArtKey, React.ReactNode> = {
  gate: (
    <>
      <path d="M92 126h176M104 112h152l16 14H88z" {...line} fill="#3b4a4d" />
      <path d="M116 126v104M136 126v104M224 126v104M244 126v104" {...line} />
      <path d="M156 230l14-60h20l14 60" fill={G} opacity=".22" />
      <g transform="rotate(-8 300 178)">
        <rect x="268" y="142" width="62" height="86" rx="8" fill={C} />
        <path d="M280 154h14v14h-14zM304 154h14v14h-14zM280 178h14v14h-14zM304 178h6v6h-6zM312 186h6v6h-6z" fill="#1f2a33" />
        <path d="M280 206h38" stroke={G} strokeWidth="5" strokeLinecap="round" />
      </g>
    </>
  ),
  charge: (
    <>
      <path d="M78 208c0-22 10-26 28-30l24-30c5-6 10-8 18-8h50c9 0 15 3 21 10l22 28c20 3 27 10 27 30z" fill="#3b4a4d" stroke={C} strokeWidth="3" strokeLinejoin="round" />
      <path d="M132 176l17-22c2-3 4-4 8-4h12v26zM181 150h15c5 0 8 2 11 5l16 21h-42z" fill={T} opacity=".55" />
      <circle cx="118" cy="210" r="17" fill="#1f2a33" stroke={C} strokeWidth="3" />
      <circle cx="224" cy="210" r="17" fill="#1f2a33" stroke={C} strokeWidth="3" />
      <rect x="298" y="126" width="40" height="100" rx="8" fill="#3b4a4d" stroke={C} strokeWidth="3" />
      <path d="M322 140l-14 24h10l-4 20 15-26h-10z" fill={G} />
      <path d="M298 196c-16 0-12-20-28-20" {...line} stroke={G} />
    </>
  ),
  stay: (
    <>
      <path d="M70 228l62-108 62 108z" fill="#3b4a4d" stroke={C} strokeWidth="3" strokeLinejoin="round" />
      <path d="M102 228l30-54 30 54z" fill={G} opacity=".85" />
      <path d="M132 174v54" stroke="#1f2a33" strokeWidth="3" />
      <path d="M220 228v-34c0-24 24-42 54-42s54 18 54 42v34z" fill="#3b4a4d" stroke={C} strokeWidth="3" strokeLinejoin="round" />
      <path d="M220 196h108M232 196l12 14 12-14 12 14 12-14 12 14 12-14 12 14" {...line} stroke={T} />
      <path d="M262 228v-16h24v16" fill={G} />
      <circle cx="132" cy="112" r="4" fill={G} />
    </>
  ),
  corners: (
    <>
      <path d="M52 112c60 28 100 28 148 0 48 28 96 28 148 0" {...line} strokeWidth={2} />
      {[80, 120, 160, 240, 280, 320].map((x, i) => <path key={x} d={`M${x - 8} ${i % 3 === 1 ? 131 : 124}h16l-8 14z`} fill={i % 2 ? T : G} />)}
      {[74, 164, 254].map((x, i) => (
        <g key={x}>
          <path d={`M${x} 182l10-22h52l10 22z`} fill={i === 1 ? T : G} stroke={C} strokeWidth="3" strokeLinejoin="round" />
          <path d={`M${x + 6} 182v46M${x + 66} 182v46M${x + 6} 206h60`} {...line} />
        </g>
      ))}
    </>
  ),
  stage: (
    <>
      <path d="M200 176L96 84M200 176l104-92M200 176l-28-104M200 176l28-104" stroke={T} strokeWidth="10" opacity=".18" />
      <rect x="86" y="142" width="46" height="86" rx="6" fill="#3b4a4d" stroke={C} strokeWidth="3" />
      <rect x="268" y="142" width="46" height="86" rx="6" fill="#3b4a4d" stroke={C} strokeWidth="3" />
      {[109, 291].map((x) => <g key={x}><circle cx={x} cy="164" r="9" fill={G} /><circle cx={x} cy="200" r="16" fill="none" stroke={G} strokeWidth="4" /></g>)}
      <path d="M150 192h100v36H150z" fill="#3b4a4d" stroke={C} strokeWidth="3" />
      <circle cx="176" cy="186" r="14" fill="#1f2a33" stroke={T} strokeWidth="3" />
      <circle cx="224" cy="186" r="14" fill="#1f2a33" stroke={T} strokeWidth="3" />
      <path d="M164 210v8M176 206v12M188 212v6M200 204v14M212 210v8M224 206v12M236 212v6" stroke={G} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  picnic: (
    <>
      <path d="M104 150l96-42 96 42z" fill={G} opacity=".85" stroke={C} strokeWidth="3" strokeLinejoin="round" />
      <path d="M118 150v78M282 150v78M118 204h164" {...line} />
      <path d="M118 172c18 8 24 20 24 32M282 172c-18 8-24 20-24 32" {...line} stroke={T} />
      <path d="M164 192h72v12h-72z" fill="#3b4a4d" stroke={C} strokeWidth="3" />
      <path d="M180 192v-10h12v10M208 192c0-10 18-10 18 0" {...line} stroke={G} />
    </>
  ),
  tubing: (
    <>
      <path d="M56 126c90 6 130 86 288 88v18H56z" fill="#3b4a4d" />
      <path d="M56 126c90 6 130 86 288 88M56 148c84 6 124 74 220 80" {...line} stroke={T} />
      <g transform="rotate(26 190 152)">
        <ellipse cx="190" cy="158" rx="44" ry="17" fill={G} stroke={C} strokeWidth="3" />
        <ellipse cx="190" cy="154" rx="18" ry="6" fill="#1f2a33" />
        <path d="M184 150l4-26 16 18M190 126l-18-14" {...line} strokeWidth={6} />
        <circle cx="189" cy="112" r="9" fill={C} />
      </g>
    </>
  ),
  kart: (
    <>
      <path d="M48 230c60-34 104-10 150-26s70-44 154-36" {...line} strokeWidth={14} stroke="#3b4a4d" />
      <path d="M48 230c60-34 104-10 150-26s70-44 154-36" {...line} strokeWidth={2} strokeDasharray="10 12" stroke={G} />
      <g transform="translate(0 -14)">
        <path d="M130 190l22-34h62l34 22v14H130z" fill={G} stroke={C} strokeWidth="3" strokeLinejoin="round" />
        <path d="M152 156l16-32h44l10 36M190 124v32" {...line} />
        <circle cx="184" cy="142" r="9" fill={T} />
        <circle cx="150" cy="198" r="19" fill="#1f2a33" stroke={C} strokeWidth="4" />
        <circle cx="232" cy="198" r="19" fill="#1f2a33" stroke={C} strokeWidth="4" />
      </g>
      <path d="M92 190H64M100 172H78" {...line} stroke={T} />
    </>
  ),
};

export function EventArt({ scene, className = "" }: { scene: EventArtKey; className?: string }) {
  return (
    <svg viewBox="0 0 400 300" className={`block w-full ${className}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="300" fill="#1c2f38" />
      <circle cx="268" cy="58" r="22" fill={G} opacity=".9" />
      {[[52, 44], [112, 70], [176, 34], [326, 62], [366, 34], [28, 92]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.8" fill={C} opacity=".7" />)}
      <path d="M0 176l70-64 44 34 66-70 60 62 46-36 114 82v116H0z" fill="#27404a" />
      <path d="M0 212l92-40 78 26 90-34 140 44v92H0z" fill="#22363f" />
      <path d="M0 230h400v70H0z" fill="#172730" />
      {SCENES[scene]}
    </svg>
  );
}
