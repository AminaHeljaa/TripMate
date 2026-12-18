import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Prebaci na svijetlu temu' : 'Prebaci na tamnu temu'}
      title={isDark ? 'Svijetla tema' : 'Tamna tema'}
      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#141136]/12 bg-white/90 px-3 text-xs font-semibold text-[#141136] shadow-xs transition-all hover:border-[#6C4CF1]/40 hover:bg-white dark:border-white/15 dark:bg-[#1E194D]/90 dark:text-white dark:hover:border-[#FF4D8D]/45 cursor-pointer whitespace-nowrap shrink-0"
    >
      {isDark ? (
        <>
          <Sun className="h-4 w-4 text-[#FF9F43]" aria-hidden="true" />
          <span className="hidden sm:inline">Svijetla</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-[#6C4CF1]" aria-hidden="true" />
          <span className="hidden sm:inline">Tamna</span>
        </>
      )}
    </button>
  );
}
