import { Moon, Sun, Download } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onGoHome: () => void;
}

export function Header({ darkMode, onToggleDarkMode, onGoHome }: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-neutral-800 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
          aria-label="INSTAFLUX Home"
        >
          <div className="w-8 h-8 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 flex items-center justify-center transition-transform group-hover:scale-105">
            <Download className="w-4 h-4 stroke-[2.5]" />
          </div>
          <span className="font-bold tracking-tight text-lg text-neutral-950 dark:text-white">
            INSTAFLUX
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600 dark:text-neutral-400">
          <a
            href="#home"
            onClick={onGoHome}
            className="hover:text-neutral-950 dark:hover:text-white transition-colors"
          >
            Home
          </a>
          <a
            href="#how-it-works"
            className="hover:text-neutral-950 dark:hover:text-white transition-colors"
          >
            How It Works
          </a>
          <a
            href="#faq"
            className="hover:text-neutral-950 dark:hover:text-white transition-colors"
          >
            FAQ
          </a>
          <a
            href="#privacy"
            className="hover:text-neutral-950 dark:hover:text-white transition-colors"
          >
            Privacy Policy
          </a>
        </nav>

        <button
          onClick={onToggleDarkMode}
          className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Light mode' : 'Dark mode'}
        >
          {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
