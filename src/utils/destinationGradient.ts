// Deterministički gradient za putovanja bez odabrane fotografije
// (nikada ne prikazuje fotografiju nekog drugog mjesta kao zamjenu)

const DESTINATION_GRADIENTS = [
  'linear-gradient(135deg, #141136 0%, #FF4D8D 55%, #FF9F43 100%)',
  'linear-gradient(135deg, #141136 0%, #12C9B7 52%, #6C4CF1 100%)',
  'linear-gradient(135deg, #6C4CF1 0%, #FF4D8D 50%, #FF9F43 100%)',
  'linear-gradient(135deg, #141136 0%, #0E9F91 48%, #FF9F43 100%)',
];

export function getDestinationGradient(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return DESTINATION_GRADIENTS[hash % DESTINATION_GRADIENTS.length];
}
