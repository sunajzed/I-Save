import { useRef, useState } from 'react';
import { Trash2, Clock, ExternalLink, Download, Upload } from 'lucide-react';
import type { DownloadHistoryItem, InstagramContentType } from '../types/instagram';

interface HistorySectionProps {
  history: DownloadHistoryItem[];
  onClearHistory: () => void;
  onSelectUrl: (url: string) => void;
  onImportHistory?: (items: DownloadHistoryItem[]) => void;
}

const FILTERS: ('all' | InstagramContentType)[] = [
  'all',
  'reel',
  'post',
  'carousel',
  'youtube',
];

export function HistorySection({
  history,
  onClearHistory,
  onSelectUrl,
  onImportHistory,
}: HistorySectionProps) {
  const [filter, setFilter] = useState<'all' | InstagramContentType>('all');
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (history.length === 0 && !onImportHistory) {
    return null;
  }

  const filtered =
    filter === 'all' ? history : history.filter((item) => item.contentType === filter);

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(history, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `instaflux_history_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onImportHistory) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed)) {
          onImportHistory(parsed);
        }
      } catch {
        // Ignore invalid JSON
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (history.length === 0) {
    return null;
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-neutral-950 dark:text-white">
          <Clock className="w-4 h-4 text-neutral-500" />
          <span>Recent Downloads</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 p-1 rounded-lg">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                  filter === f
                    ? 'bg-white dark:bg-neutral-800 text-neutral-950 dark:text-white shadow-xs'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <button
            onClick={handleExport}
            className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer ml-1"
            title="Export history JSON"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export</span>
          </button>

          {onImportHistory && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-white transition-colors cursor-pointer"
                title="Import history JSON"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import</span>
              </button>
            </>
          )}

          <button
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer ml-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelectUrl(item.url)}
            className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600 transition-colors text-left cursor-pointer"
          >
            {item.thumbnail ? (
              item.contentType === 'reel' || item.contentType === 'story' || item.contentType === 'youtube' ? (
                <video
                  src={`${item.thumbnail}#t=0.1`}
                  muted
                  playsInline
                  preload="metadata"
                  className="w-12 h-12 rounded-lg object-cover bg-neutral-100 dark:bg-neutral-800 shrink-0"
                />
              ) : (
                <img
                  src={item.thumbnail}
                  alt={item.username || 'Media'}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                  className="w-12 h-12 rounded-lg object-cover bg-neutral-100 dark:bg-neutral-800 shrink-0"
                />
              )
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
