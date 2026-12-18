import { Compass, Plane } from 'lucide-react';

/**
 * Lively, vibrant coastal-travel backdrop for MyTripsPage and ProfilePage.
 * Combines sunlit sand/peach/turquoise washes (or deep ocean bioluminescence in dark mode)
 * with visible flight routes, waypoints, and travel motifs.
 */
export function TravelPageBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* Živa bazna podloga: toplo sunce, pijesak i tirkizno more (svijetla) / duboki okean (tamna) */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#FFE7C2] via-[#FFF5E4] to-[#C9F3F0] transition-colors duration-300 dark:from-[#05121F] dark:via-[#0A2036] dark:to-[#072B36]" />

      {/* Živi plutajući odsjaji pozicionirani tako da se vide i iza širih kartica */}
      <div
        className="tm-drift-slow absolute -top-12 left-[4%] h-[28rem] w-[28rem] rounded-full opacity-90 blur-3xl dark:opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(255,193,69,0.52) 0%, rgba(255,107,87,0.28) 48%, rgba(255,107,87,0) 76%)',
        }}
      />
      <div
        className="tm-drift-reverse absolute top-[8%] right-[2%] h-[30rem] w-[30rem] rounded-full opacity-90 blur-3xl dark:opacity-65"
        style={{
          background:
            'radial-gradient(circle, rgba(15,163,163,0.42) 0%, rgba(15,163,163,0.16) 52%, rgba(15,163,163,0) 76%)',
        }}
      />
      <div
        className="tm-drift-slow absolute top-[46%] left-[24%] h-[26rem] w-[26rem] rounded-full opacity-75 blur-3xl dark:opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(255,107,87,0.3) 0%, rgba(255,193,69,0.18) 50%, transparent 78%)',
        }}
      />
      <div
        className="tm-drift-reverse absolute right-[12%] bottom-[-4rem] h-[28rem] w-[28rem] rounded-full opacity-85 blur-3xl dark:opacity-55"
        style={{
          background:
            'radial-gradient(circle, rgba(15,163,163,0.38) 0%, rgba(255,193,69,0.14) 55%, transparent 78%)',
        }}
      />

      {/* Suptilna tačkasta mreža atlasa */}
      <div
        className="absolute inset-0 opacity-[0.42] dark:hidden"
        style={{
          backgroundImage: 'radial-gradient(rgba(16, 42, 67, 0.16) 1.15px, transparent 1.15px)',
          backgroundSize: '26px 26px',
        }}
      />
      <div
        className="absolute inset-0 hidden opacity-[0.28] dark:block"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 246, 233, 0.18) 1.15px, transparent 1.15px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Vidljive isprekidane avionske rute, tačke destinacija i morski valovi */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        {/* Gornja ruta putovanja */}
        <path
          d="M -60 190 C 260 65, 560 275, 920 130 C 1160 35, 1320 105, 1500 45"
          fill="none"
          stroke="currentColor"
          className="text-[#0FA3A3]/45 dark:text-[#0FA3A3]/42"
          strokeWidth="2.4"
          strokeDasharray="8 10"
          strokeLinecap="round"
        />

        {/* Srednja / donja valovita ruta */}
        <path
          d="M -40 710 C 310 570, 650 800, 1020 635 C 1220 545, 1350 595, 1490 520"
          fill="none"
          stroke="currentColor"
          className="text-[#FF6B57]/38 dark:text-[#FF6B57]/34"
          strokeWidth="2.2"
          strokeDasharray="7 10"
          strokeLinecap="round"
        />

        {/* Suptilni obalni val pri dnu */}
        <path
          d="M 0 830 Q 360 770 720 825 T 1440 795 L 1440 900 L 0 900 Z"
          className="fill-[#0FA3A3]/[0.07] dark:fill-[#0FA3A3]/[0.09]"
        />

        {/* Tačke destinacija na rutama */}
        <circle cx="245" cy="138" r="5.5" className="fill-[#E08A00]/75 dark:fill-[#FFC145]/70" />
        <circle cx="245" cy="138" r="13" className="fill-[#FFC145]/25 dark:fill-[#FFC145]/20" />

        <circle cx="920" cy="130" r="5.5" className="fill-[#0FA3A3]/80 dark:fill-[#0FA3A3]/75" />
        <circle cx="920" cy="130" r="14" className="fill-[#0FA3A3]/24 dark:fill-[#0FA3A3]/22" />

        <circle cx="1020" cy="635" r="5.5" className="fill-[#FF6B57]/75 dark:fill-[#FF6B57]/65" />
        <circle cx="1020" cy="635" r="13" className="fill-[#FF6B57]/24 dark:fill-[#FF6B57]/20" />
      </svg>

      {/* Diskretni kompas i avioni */}
      <Compass
        strokeWidth={1.15}
        className="tm-drift-slow absolute top-20 right-[3%] h-40 w-40 text-[#102A43]/[0.075] sm:h-48 sm:w-48 dark:text-[#FFF6E9]/[0.065]"
      />
      <Plane
        strokeWidth={1.5}
        className="tm-plane-bob absolute top-[13%] left-[2.5%] h-8 w-8 -rotate-12 text-[#0FA3A3]/45 sm:h-10 sm:w-10 dark:text-[#0FA3A3]/50"
      />
      <Plane
        strokeWidth={1.5}
        className="tm-plane-bob absolute right-[4%] bottom-[12%] h-8 w-8 rotate-12 text-[#FF6B57]/45 sm:h-9 sm:w-9 dark:text-[#FFC145]/42"
      />
    </div>
  );
}
