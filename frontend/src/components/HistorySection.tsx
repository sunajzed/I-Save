import { Trash2, Clock, ExternalLink } from 'lucide-react';
import type { DownloadHistoryItem } from '../types/instagram';

interface HistorySectionProps {
  history: DownloadHistoryItem[];
  onClearHistory: () => void;
  onSelectUrl: (url: string) => void;
}

export function HistorySection({
  history,
  onClearHistory,
  onSelectUrl,
}: HistorySectionProps) {
  if (history.length === 0) {
    return null;
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-950 dark:text-white">
          <Clock className="w-4 h-4 text-neutral-500" />
          <span>Recent Downloads</span>
        </div>
        <button
          onClick={onClearHistory}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Clear History</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {history.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelectUrl(item.url)}
            className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors text-left cursor-pointer"
          >
            {item.thumbnail ? (
              <img
                src={item.thumbnail}
                alt={item.username || 'Instagram media'}
                className="w-12 h-12 rounded-lg object-cover bg-neutral-100 dark:bg-neutral-800 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-xs font-bold uppercase text-neutral-500 shrink-0">
                {item.contentType.slice(0, 2)}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-neutral-950 dark:text-white truncate">
                {item.username ? `@${item.username}` : item.contentType}
              </p>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {new Date(item.downloadedAt).toLocaleDateString()} · {item.contentType}
              </p>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          </button>
        ))}
      </div>
    </section>
  );
}
