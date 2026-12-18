import confetti from 'canvas-confetti';

// Pokreće kratku konfete proslavu u bojama TripMate-a uz poštovanje prefers-reduced-motion
export function triggerCelebrationConfetti(): void {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  confetti({
    particleCount: 68,
    spread: 70,
    origin: { y: 0.62 },
    colors: ['#FF4D8D', '#FF9F43', '#12C9B7', '#6C4CF1'],
    disableForReducedMotion: true,
  });
}
