// Mirna pozadina s diskretnim motivima mape, kontura i ruta za radne ekrane

export function MapRouteBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-[0.07] dark:opacity-[0.1]"
    >
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full text-[#141136] dark:text-[#12C9B7]"
      >
        <defs>
          <pattern id="tm-map-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              strokeOpacity="0.35"
            />
          </pattern>
        </defs>
        <rect width="1440" height="900" fill="url(#tm-map-grid)" />

        {/* Diskretne topografske krivulje */}
        <path
          d="M-60 220 C 180 140, 340 280, 580 200 C 820 120, 1020 260, 1500 160"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.45"
        />
        <path
          d="M-40 620 C 260 520, 480 680, 740 560 C 980 450, 1220 590, 1500 490"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.4"
        />

        {/* Isprekidane putne rute */}
        <path
          d="M 110 740 Q 420 420, 760 470 T 1310 190"
          fill="none"
          stroke="#12C9B7"
          strokeWidth="2.4"
          strokeDasharray="8 10"
          strokeLinecap="round"
        />
        <circle cx="110" cy="740" r="6" fill="#FF4D8D" />
        <circle cx="760" cy="470" r="5" fill="#FF9F43" />
        <circle cx="1310" cy="190" r="6" fill="#12C9B7" />
      </svg>
    </div>
  );
}
