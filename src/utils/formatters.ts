export function formatKM(amount: number): string {
  const formatted = new Intl.NumberFormat('bs-BA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} KM`;
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '';
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return new Intl.DateTimeFormat('bs-BA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(parsed);
}

export function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return `${startDate} – ${endDate}`;
  }
  const startStr = new Intl.DateTimeFormat('bs-BA', {
    day: 'numeric',
    month: 'short',
  }).format(start);
  const endStr = new Intl.DateTimeFormat('bs-BA', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(end);
  return `${startStr} – ${endStr}`;
}

export function getCountdownLabel(startDate: string, endDate: string): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return 'Planirano';
  }

  const diffDays = Math.ceil((start.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > 1) return `Za ${diffDays} dana`;
  if (diffDays === 1) return 'Sutra polazak';
  if (diffDays === 0) return 'Polazak danas';
  if (today <= end) return 'U toku';
  return 'Završeno';
}

export function getInitials(firstName: string, lastName: string): string {
  const f = firstName?.trim().charAt(0).toUpperCase() ?? '';
  const l = lastName?.trim().charAt(0).toUpperCase() ?? '';
  return `${f}${l}` || 'TM';
}
