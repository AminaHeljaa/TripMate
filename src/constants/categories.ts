import { BedDouble, Car, Compass, Receipt, Utensils, type LucideIcon } from 'lucide-react';
import type { ExpenseCategory } from '../types/models';

export interface CategoryMeta {
  label: ExpenseCategory;
  icon: LucideIcon;
  hex: string;
  badgeClass: string;
  iconBoxClass: string;
}

/**
 * Dosljedne boje i ikone za svaku kategoriju troška u cijeloj TripMate aplikaciji
 */
export const EXPENSE_CATEGORY_META: Record<ExpenseCategory, CategoryMeta> = {
  Smještaj: {
    label: 'Smještaj',
    icon: BedDouble,
    hex: '#6C4CF1',
    badgeClass:
      'bg-[#6C4CF1]/12 text-[#5B3CE0] dark:bg-[#6C4CF1]/25 dark:text-[#C4B5FD]',
    iconBoxClass:
      'bg-[#6C4CF1]/12 text-[#6C4CF1] border-[#6C4CF1]/25 dark:bg-[#6C4CF1]/20 dark:text-[#C4B5FD]',
  },
  Prevoz: {
    label: 'Prevoz',
    icon: Car,
    hex: '#12C9B7',
    badgeClass:
      'bg-[#12C9B7]/14 text-[#0A8A7D] dark:bg-[#12C9B7]/22 dark:text-[#5EEAD4]',
    iconBoxClass:
      'bg-[#12C9B7]/14 text-[#12C9B7] border-[#12C9B7]/30 dark:bg-[#12C9B7]/20 dark:text-[#5EEAD4]',
  },
  Hrana: {
    label: 'Hrana',
    icon: Utensils,
    hex: '#FF4D8D',
    badgeClass:
      'bg-[#FF4D8D]/14 text-[#D9266B] dark:bg-[#FF4D8D]/22 dark:text-[#FDA4AF]',
    iconBoxClass:
      'bg-[#FF4D8D]/14 text-[#FF4D8D] border-[#FF4D8D]/30 dark:bg-[#FF4D8D]/20 dark:text-[#FDA4AF]',
  },
  Aktivnosti: {
    label: 'Aktivnosti',
    icon: Compass,
    hex: '#FF9F43',
    badgeClass:
      'bg-[#FF9F43]/16 text-[#C26912] dark:bg-[#FF9F43]/22 dark:text-[#FCD34D]',
    iconBoxClass:
      'bg-[#FF9F43]/16 text-[#FF9F43] border-[#FF9F43]/30 dark:bg-[#FF9F43]/20 dark:text-[#FCD34D]',
  },
  Ostalo: {
    label: 'Ostalo',
    icon: Receipt,
    hex: '#64748B',
    badgeClass:
      'bg-slate-500/12 text-slate-700 dark:bg-slate-400/20 dark:text-slate-300',
    iconBoxClass:
      'bg-slate-500/12 text-slate-600 border-slate-400/25 dark:bg-slate-400/15 dark:text-slate-300',
  },
};
