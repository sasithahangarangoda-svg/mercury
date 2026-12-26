/**
 * Subtle glowing constellation matching Hermes' wing silhouette:
 * dense covert base → rising mid feathers → long hooked primaries.
 */
export function HermesWingConstellation({
  className = "auth-constellation",
}: {
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 260 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <filter id="auth-star-glow" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="1.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <g className="auth-constellation-lines">
        {/* Outer silhouette — hooked wing */}
        <path d="M72 248 C 48 220, 42 176, 58 140 C 72 110, 92 78, 118 48 C 136 28, 152 18, 164 16" />
        <path d="M164 16 C 172 28, 178 48, 182 72" />
        <path d="M182 72 C 198 68, 218 78, 232 98 C 244 116, 248 136, 242 152" />
        <path d="M242 152 C 228 168, 206 182, 178 192 C 148 204, 118 220, 96 240 C 86 250, 78 252, 72 248" />

        {/* Covert / base cluster */}
        <path d="M72 248 L 88 228 L 104 214 L 118 208" />
        <path d="M88 228 L 102 236 L 96 240" />
        <path d="M104 214 L 120 222 L 118 208" />

        {/* Rising mid shafts */}
        <path d="M118 208 L 128 160 L 136 112 L 148 68 L 164 16" />
        <path d="M104 214 L 122 168 L 142 118 L 158 78 L 172 42" />
        <path d="M120 222 L 148 170 L 172 128 L 192 96 L 210 78" />
        <path d="M118 208 L 156 172 L 192 148 L 220 132 L 242 152" />

        {/* Primary tip links */}
        <path d="M164 16 L 172 42 L 182 72" />
        <path d="M172 42 L 192 96 L 210 78 L 232 98" />
        <path d="M192 148 L 220 132 L 232 98" />
      </g>

      <g className="auth-constellation-stars" filter="url(#auth-star-glow)">
        {/* Base coverts */}
        <circle cx="72" cy="248" r="1.7" />
        <circle cx="88" cy="228" r="1.4" />
        <circle cx="96" cy="240" r="1.3" />
        <circle cx="102" cy="236" r="1.3" />
        <circle cx="104" cy="214" r="1.4" />
        <circle cx="118" cy="208" r="1.5" />
        <circle cx="120" cy="222" r="1.3" />

        {/* Mid wing */}
        <circle cx="128" cy="160" r="1.4" />
        <circle cx="122" cy="168" r="1.3" />
        <circle cx="136" cy="112" r="1.4" />
        <circle cx="142" cy="118" r="1.3" />
        <circle cx="148" cy="68" r="1.4" />
        <circle cx="148" cy="170" r="1.3" />
        <circle cx="156" cy="172" r="1.3" />
        <circle cx="158" cy="78" r="1.4" />
        <circle cx="172" cy="128" r="1.3" />
        <circle cx="192" cy="148" r="1.4" />

        {/* Long primaries — vertical crest + outer fan */}
        <circle cx="164" cy="16" r="1.7" />
        <circle cx="172" cy="42" r="1.5" />
        <circle cx="182" cy="72" r="1.5" />
        <circle cx="192" cy="96" r="1.4" />
        <circle cx="210" cy="78" r="1.5" />
        <circle cx="220" cy="132" r="1.4" />
        <circle cx="232" cy="98" r="1.5" />
        <circle cx="242" cy="152" r="1.5" />
        <circle cx="178" cy="192" r="1.3" />
      </g>
    </svg>
  );
}
