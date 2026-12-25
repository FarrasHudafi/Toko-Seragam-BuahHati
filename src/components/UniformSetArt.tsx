export type UniformJenjang = "sd" | "smp" | "sma" | "pramuka";

const PALETTE: Record<
  UniformJenjang,
  {
    shirt: string;
    shirtShadow: string;
    pants: string;
    pantsShade: string;
    tie: string;
    tieHighlight: string;
    badge: string;
  }
> = {
  sd: {
    shirt: "#ffffff",
    shirtShadow: "#e5e7eb",
    pants: "#b91c1c",
    pantsShade: "#991b1b",
    tie: "#b91c1c",
    tieHighlight: "#dc2626",
    badge: "#b91c1c",
  },
  smp: {
    shirt: "#ffffff",
    shirtShadow: "#e5e7eb",
    pants: "#1e3a8a",
    pantsShade: "#172554",
    tie: "#1e3a8a",
    tieHighlight: "#2563eb",
    badge: "#1e3a8a",
  },
  sma: {
    shirt: "#ffffff",
    shirtShadow: "#e5e7eb",
    pants: "#64748b",
    pantsShade: "#475569",
    tie: "#64748b",
    tieHighlight: "#94a3b8",
    badge: "#475569",
  },
  pramuka: {
    shirt: "#c7a373",
    shirtShadow: "#b08b5a",
    pants: "#4b2e16",
    pantsShade: "#3a220f",
    tie: "#dc2626",
    tieHighlight: "#ffffff",
    badge: "#78350f",
  },
};

const STROKE = "#1f2937";

/**
 * Ilustrasi vektor setelan seragam (SD, SMP, SMA, Pramuka)
 * dengan posisi bahu dan kerah sejajar antar kartu.
 */
export default function UniformSetArt({
  jenjang,
  className = "",
}: {
  jenjang: UniformJenjang;
  className?: string;
}) {
  const c = PALETTE[jenjang];
  const isLongPants = jenjang === "sma" || jenjang === "pramuka";
  const isPramuka = jenjang === "pramuka";

  return (
    <svg
      viewBox="32 28 176 234"
      role="img"
      aria-label={`Ilustrasi seragam ${jenjang.toUpperCase()}`}
      className={`h-full w-full ${className}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* --- BAWAHAN (Celana Pendek SD/SMP atau Celana Panjang SMA/Pramuka) --- */}
      {isLongPants ? (
        <g>
          {/* Siluet celana panjang */}
          <path
            d="M83 142 H157 L163 252 H125 L120 179 L115 252 H77 Z"
            fill={c.pants}
            stroke={STROKE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Lipatan tengah celana */}
          <path
            d="M97 176 L95 247 M143 176 L145 247"
            stroke={c.pantsShade}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Garis lipatan kelim bawah */}
          <path
            d="M78 245 H115 M125 245 H162"
            stroke={STROKE}
            strokeWidth="1.25"
            strokeOpacity="0.45"
          />
          {/* Saku miring dan resleting depan */}
          <path
            d="M84 150 Q92 156 91 168 M156 150 Q148 156 149 168 M120 143 V169"
            fill="none"
            stroke={STROKE}
            strokeWidth="1.4"
            strokeOpacity="0.45"
            strokeLinecap="round"
          />
        </g>
      ) : (
        <g>
          {/* Siluet celana pendek */}
          <path
            d="M83 142 H157 L165 204 H125 L120 176 L115 204 H75 Z"
            fill={c.pants}
            stroke={STROKE}
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* Bayangan lipatan tengah */}
          <path
            d="M97 173 L95 199 M143 173 L145 199"
            stroke={c.pantsShade}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Kelim bawah celana pendek */}
          <path
            d="M76 198 H115 M125 198 H164"
            stroke={STROKE}
            strokeWidth="1.25"
            strokeOpacity="0.45"
          />
          {/* Saku dan resleting depan */}
          <path
            d="M84 150 Q92 156 91 167 M156 150 Q148 156 149 167 M120 143 V167"
            fill="none"
            stroke={STROKE}
            strokeWidth="1.4"
            strokeOpacity="0.45"
            strokeLinecap="round"
          />
        </g>
      )}

      {/* --- ATASAN (Kemeja Lengan Pendek) --- */}
      <g>
        {/* Badan dan lengan kemeja */}
        <path
          d="M101 38 L82 47 L52 75 L69 94 L83 82 V137 H157 V82 L171 94 L188 75 L158 47 L139 38 Z"
          fill={c.shirt}
          stroke={STROKE}
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Jahitan bahu dan kelim lengan */}
        <path
          d="M82 47 L83 82 M158 47 L157 82 M56 79 L72 91 M184 79 L168 91"
          fill="none"
          stroke={STROKE}
          strokeWidth="1.25"
          strokeOpacity="0.35"
          strokeLinecap="round"
        />

        {/* Lipatan kancing tengah */}
        <path
          d="M120 55 V136"
          stroke={STROKE}
          strokeWidth="1.2"
          strokeOpacity="0.25"
        />

        {/* Kerah belakang bagian dalam */}
        <path
          d="M101 38 Q120 46 139 38"
          fill={c.shirtShadow}
          stroke={STROKE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Kerah kiri dan kanan */}
        <path
          d="M101 38 L120 53 L107 62 L95 45 Z"
          fill={c.shirt}
          stroke={STROKE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M139 38 L120 53 L133 62 L145 45 Z"
          fill={c.shirt}
          stroke={STROKE}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Saku & Lencana */}
        {isPramuka ? (
          <g>
            {/* Dua saku dada bertutup khas Pramuka */}
            <path
              d="M90 73 H109 V94 L99.5 98 L90 94 Z"
              fill={c.shirt}
              stroke={STROKE}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M89 73 H110 V78 L99.5 83 L89 78 Z"
              fill={c.shirtShadow}
              stroke={STROKE}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="99.5" cy="79" r="1.4" fill={STROKE} />

            <path
              d="M131 73 H150 V94 L140.5 98 L131 94 Z"
              fill={c.shirt}
              stroke={STROKE}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M130 73 H151 V78 L140.5 83 L130 78 Z"
              fill={c.shirtShadow}
              stroke={STROKE}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle cx="140.5" cy="79" r="1.4" fill={STROKE} />
          </g>
        ) : (
          <g>
            {/* Saku dada kiri (sisi kanan gambar) */}
            <path
              d="M131 74 H149 V94 L140 97 L131 94 Z"
              fill={c.shirt}
              stroke={STROKE}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Emblem jenjang di saku */}
            <rect
              x="136.5"
              y="79"
              width="7"
              height="8.5"
              rx="1.2"
              fill={c.badge}
              stroke={STROKE}
              strokeWidth="1"
            />
            <path d="M138.2 82.5 H141.8" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        )}

        {/* Dasi Sekolah / Hasduk Pramuka */}
        {isPramuka ? (
          <g>
            {/* Pita hasduk melingkar di bawah kerah */}
            <path
              d="M111 49 L120 58 L129 49"
              fill="none"
              stroke="#dc2626"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            {/* Ujung hasduk merah-putih */}
            <path
              d="M115 58 L111 112 L120 124 L129 112 L125 58 Z"
              fill="#ffffff"
              stroke={STROKE}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M117.3 58 L114.6 111 L120 119 L125.4 111 L122.7 58 Z"
              fill="#dc2626"
            />
            {/* Ring hasduk */}
            <rect
              x="115"
              y="52"
              width="10"
              height="7"
              rx="2"
              fill="#92400e"
              stroke={STROKE}
              strokeWidth="1.5"
            />
          </g>
        ) : (
          <g>
            {/* Badan dasi */}
            <path
              d="M116 58 L113 114 L120 125 L127 114 L124 58 Z"
              fill={c.tie}
              stroke={STROKE}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            {/* Garis aksen halus di dasi */}
            <path
              d="M118.5 64 L117.5 111"
              stroke={c.tieHighlight}
              strokeWidth="1.2"
              strokeOpacity="0.6"
              strokeLinecap="round"
            />
            {/* Simpul dasi */}
            <path
              d="M114.5 51 H125.5 L124 59 H116 Z"
              fill={c.tie}
              stroke={STROKE}
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>

      {/* --- IKAT PINGGANG / SABUK --- */}
      <g>
        <rect
          x="83"
          y="135"
          width="74"
          height="8"
          rx="1"
          fill="#1f2937"
          stroke={STROKE}
          strokeWidth="1.6"
        />
        {/* Kolong sabuk */}
        <rect x="95" y="134" width="4" height="10" rx="0.5" fill="#111827" />
        <rect x="141" y="134" width="4" height="10" rx="0.5" fill="#111827" />
        {/* Kepala sabuk */}
        <rect
          x="114"
          y="134.5"
          width="12"
          height="9"
          rx="1.2"
          fill="#d1d5db"
          stroke={STROKE}
          strokeWidth="1.5"
        />
        <rect x="117" y="137" width="6" height="4" rx="0.5" fill="#9ca3af" />
      </g>
    </svg>
  );
}
