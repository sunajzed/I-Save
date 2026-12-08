import { ClipboardPaste, X, ArrowRight, Loader2, ShieldCheck } from 'lucide-react';
import { detectInstagramUrlType } from '../services/api';

interface DownloaderCardProps {
  url: string;
  onChangeUrl: (val: string) => void;
  onFetch: (overrideUrl?: string) => void;
  loading: boolean;
  onPasteError: (msg: string) => void;
  autoFetch: boolean;
  onToggleAutoFetch: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  reel: 'Reel Detected',
  post: 'Post Detected',
  carousel: 'Carousel Detected',
  story: 'Story Detected',
  profile: 'Profile Detected',
};

export function DownloaderCard({
  url,
  onChangeUrl,
  onFetch,
  loading,
  onPasteError,
  autoFetch,
  onToggleAutoFetch,
}: DownloaderCardProps) {
  const detectedType = url ? detectInstagramUrlType(url) : null;

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        const trimmed = text.trim();
        onChangeUrl(trimmed);
        if (autoFetch && detectInstagramUrlType(trimmed)) {
          onFetch(trimmed);
        }
      }
    } catch {
      onPasteError('Clipboard access denied. Please paste the URL manually.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loading && url.trim()) {
      onFetch();
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3 sm:p-4 shadow-sm"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 flex items-center">
            <input
              type="url"
              value={url}
              onChange={(e) => onChangeUrl(e.target.value)}
              placeholder="Paste Instagram URL here..."
              disabled={loading}
              aria-label="Instagram URL"
              className="w-full h-12 sm:h-13 pl-4 pr-20 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 text-neutral-950 dark:text-white placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-950 dark:focus:ring-white text-base transition-all"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {url ? (
                <button
                  type="button"
                  onClick={() => onChangeUrl('')}
                  disabled={loading}
                  className="p-2 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 rounded-lg transition-colors cursor-pointer"
                  aria-label="Clear URL"
                  title="Clear"
                >
                  <X className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handlePaste}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors cursor-pointer"
                  aria-label="Paste from clipboard"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Paste</span>
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !url.trim()}
            className="h-12 sm:h-13 px-6 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Fetching...</span>
              </>
            ) : (
              <>
                <span>Fetch</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>

        <div className="mt-3 px-1 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-2">
            <span>Reels · Posts · Carousels · Stories · Profiles</span>
            {detectedType && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
                {TYPE_LABELS[detectedType]}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 text-neutral-500 dark:text-neutral-400">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoFetch}
                onChange={onToggleAutoFetch}
                className="rounded border-neutral-300 dark:border-neutral-700 accent-neutral-950 dark:accent-white"
              />
              <span>Auto-fetch</span>
            </label>
            <div className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>No password required.</span>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
