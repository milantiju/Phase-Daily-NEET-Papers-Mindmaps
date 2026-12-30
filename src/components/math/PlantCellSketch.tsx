export function PlantCellSketch() {
  return (
    <figure className="my-4 flex flex-col items-center">
      <svg
        viewBox="0 0 420 220"
        className="w-full max-w-sm"
        role="img"
        aria-label="Hand-drawn ink diagram of a typical plant cell showing Cell Wall, Central Vacuole, Nucleus, and Chloroplast"
      >
        {/* Outer Cell Wall (hexagonal double-wall ink sketch) */}
        <polygon
          points="155,32 265,32 308,108 265,188 155,188 112,108"
          fill="#FAF6EE"
          stroke="#1A1A1A"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <polygon
          points="160,40 260,40 298,108 260,180 160,180 122,108"
          fill="#FDFBF7"
          stroke="#1A1A1A"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Central Vacuole */}
        <path
          d="M 155,70 C 175,55 208,62 206,105 C 204,148 175,162 152,148 C 134,136 135,84 155,70 Z"
          fill="#FAF6EE"
          stroke="#1A1A1A"
          strokeWidth="1.4"
        />

        {/* Nucleus + Nucleolus */}
        <circle
          cx="245"
          cy="112"
          r="26"
          fill="#FAF6EE"
          stroke="#1A1A1A"
          strokeWidth="1.6"
        />
        <circle
          cx="245"
          cy="112"
          r="9"
          fill="#1A1A1A"
          fillOpacity="0.18"
          stroke="#1A1A1A"
          strokeWidth="1.2"
        />

        {/* Chloroplasts with grana stacks */}
        <g transform="translate(185, 52) rotate(-10)">
          <ellipse cx="0" cy="0" rx="16" ry="8" fill="#FAF6EE" stroke="#1A1A1A" strokeWidth="1.3" />
          <line x1="-8" y1="-3" x2="-8" y2="3" stroke="#1A1A1A" strokeWidth="1.1" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke="#1A1A1A" strokeWidth="1.1" />
          <line x1="8" y1="-3" x2="8" y2="3" stroke="#1A1A1A" strokeWidth="1.1" />
        </g>

        <g transform="translate(178, 162) rotate(15)">
          <ellipse cx="0" cy="0" rx="17" ry="8" fill="#FAF6EE" stroke="#1A1A1A" strokeWidth="1.3" />
          <line x1="-8" y1="-3" x2="-8" y2="3" stroke="#1A1A1A" strokeWidth="1.1" />
          <line x1="0" y1="-4" x2="0" y2="4" stroke="#1A1A1A" strokeWidth="1.1" />
          <line x1="8" y1="-3" x2="8" y2="3" stroke="#1A1A1A" strokeWidth="1.1" />
        </g>

        {/* Mitochondrion */}
        <g transform="translate(238, 162) rotate(-18)">
          <ellipse cx="0" cy="0" rx="15" ry="7" fill="#FAF6EE" stroke="#1A1A1A" strokeWidth="1.2" />
          <path d="M -10,0 Q -5,-4 0,0 T 10,0" fill="none" stroke="#1A1A1A" strokeWidth="1" />
        </g>

        {/* Callout lines & labels */}
        <line x1="92" y1="45" x2="145" y2="55" stroke="#1A1A1A" strokeWidth="1" />
        <text x="86" y="48" textAnchor="end" fontSize="11" fontFamily="Georgia, serif" fill="#1A1A1A">
          Cell Wall
        </text>

        <line x1="82" y1="112" x2="145" y2="112" stroke="#1A1A1A" strokeWidth="1" />
        <text x="76" y="108" textAnchor="end" fontSize="11" fontFamily="Georgia, serif" fill="#1A1A1A">
          Central
        </text>
        <text x="76" y="121" textAnchor="end" fontSize="11" fontFamily="Georgia, serif" fill="#1A1A1A">
          Vacuole
        </text>

        <line x1="96" y1="172" x2="162" y2="163" stroke="#1A1A1A" strokeWidth="1" />
        <text x="90" y="176" textAnchor="end" fontSize="11" fontFamily="Georgia, serif" fill="#1A1A1A">
          Chloroplast
        </text>

        <line x1="330" y1="74" x2="266" y2="102" stroke="#1A1A1A" strokeWidth="1" />
        <text x="336" y="78" textAnchor="start" fontSize="11" fontFamily="Georgia, serif" fill="#1A1A1A">
          Nucleus
        </text>
      </svg>
    </figure>
  );
}
