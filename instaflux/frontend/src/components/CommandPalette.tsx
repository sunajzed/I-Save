import { useEffect } from 'react';
import { Download, FolderDown, Moon, Trash2, X } from 'lucide-react';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onGoDownloader: () => void;
  onGoDownloads: () => void;
  onToggleTheme: () => void;
  onClearHistory: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onGoDownloader,
  onGoDownloads,
  onToggleTheme,
  onClearHistory,
}: CommandPaletteProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const actions = [
    {
      label: 'Go to Downloader',
      icon: <Download className="w-4 h-4" />,
      run: () => {
        onGoDownloader();
        onClose();
      },
    },
    {
      label: 'Open Downloads Dashboard',
      icon: <FolderDown className="w-4 h-4" />,
      run: () => {
        onGoDownloads();
        onClose();
      },
    },
    {
      label: 'Toggle Light / Dark Theme',
      icon: <Moon className="w-4 h-4" />,
      run: () => {
        onToggleTheme();
        onClose();
      },
    },
    {
      label: 'Clear Recent History',
      icon: <Trash2 className="w-4 h-4 text-red-500" />,
      run: () => {
        onClearHistory();
        onClose();
      },
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <span className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Quick Actions (Ctrl+K)
          </span>
          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-2 space-y-1">
          {actions.map((a) => (
            <button
              key={a.label}
              onClick={a.run}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors text-left cursor-pointer"
            >
              {a.icon}
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
