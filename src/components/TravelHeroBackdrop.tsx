import makarskaCoastImg from '../assets/images/trip_makarska_coast_1797526447023.jpg';

interface TravelHeroBackdropProps {
  variant?: 'full' | 'header';
}

// Velika pozadinska fotografija s putovanja sa sporim zumiranjem i zaštitnim gradient slojem
export function TravelHeroBackdrop({ variant = 'full' }: TravelHeroBackdropProps) {
  if (variant === 'header') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[440px] overflow-hidden"
      >
        <img
          src={makarskaCoastImg}
          alt=""
          className="animate-hero-zoom h-full w-full object-cover object-center opacity-35 dark:opacity-30"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,42,67,0.22) 0%, rgba(15,163,163,0.14) 40%, rgba(255,246,233,1) 100%)',
          }}
        />
        <div
          className="absolute inset-0 hidden dark:block"
          style={{
            background:
              'linear-gradient(180deg, rgba(16,42,67,0.55) 0%, rgba(15,163,163,0.18) 42%, rgba(16,42,67,1) 100%)',
          }}
        />
      </div>
    );
  }

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <img
        src={makarskaCoastImg}
        alt=""
        className="animate-hero-zoom h-full w-full object-cover object-center"
      />
      {/* Tamnoplavi i morski zaštitni sloj bez rozih tonova, radi visoke čitljivosti */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(112deg, rgba(16,42,67,0.82) 0%, rgba(16,42,67,0.52) 52%, rgba(15,163,163,0.22) 100%)',
        }}
      />
    </div>
  );
}
