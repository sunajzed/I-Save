import { Moon, Sun, Download, Smartphone, FolderDown } from 'lucide-react';

interface HeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onGoHome: () => void;
  activeTab: 'downloader' | 'downloads';
  onChangeTab: (tab: 'downloader' | 'downloads') => void;
  activeDownloadsCount: number;
  canInstall?: boolean;
  onInstall?: () => void;
}

export function Header({
  darkMode,
  onToggleDarkMode,
  onGoHome,
  activeTab,
  onChangeTab,
  activeDownloadsCount,
  canInstall,
  onInstall,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-neutral-200/80 dark:border-neutral-800 bg-white/90 dark:bg-neutral-950/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <button
          onClick={() => {
            onChangeTab('downloader');
            onGoHome();
          }}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
          aria-label="INSTAFLUX Home"
        >
          <div className="w-8 h-8 rounded-lg bg-violet-600 text-white flex items-center justify-center shadow-sm shadow-violet-600/30 transition-transform group-hover:scale-105">
            <Download className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold tracking-tight text-lg text-neutral-950 dark:text-white">
              INSTAFLUX
            </span>
            <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
              2.0
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              onChangeTab(activeTab === 'downloads' ? 'downloader' : 'downloads')
            }
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              activeTab === 'downloads'
                ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-600/25'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900'
            }`}
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Downloads</span>
            {activeDownloadsCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-rose-600 text-white">
                {activeDownloadsCount}
              </span>
            )}
          </button>

          {canInstall && onInstall && (
            <button
              onClick={onInstall}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Install</span>
            </button>
          )}

          <button
            onClick={onToggleDarkMode}
            className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
