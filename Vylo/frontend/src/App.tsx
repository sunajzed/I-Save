import { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw, ClipboardPaste } from 'lucide-react';
import { Header } from './components/Header';
import { DownloaderCard } from './components/DownloaderCard';
import { ResultsView } from './components/ResultsView';
import { HistorySection } from './components/HistorySection';
import { BarLoader } from './components/BarLoader';
import { DownloadsView } from './components/DownloadsView';
import { CommandPalette } from './components/CommandPalette';
import { useDownloadManager } from './hooks/useDownloadManager';
import { cleanMediaUrl, fetchInstagramMedia } from './services/api';
import type {
  DownloadHistoryItem,
  InstagramFetchResponse,
  MediaItem,
} from './types/instagram';

const HISTORY_KEY = 'instaflux_history';
const THEME_KEY = 'instaflux_theme';

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark';
  });

  const [installPrompt, setInstallPrompt] = useState<any>(null);
  const [cooldown, setCooldown] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<'downloader' | 'downloads'>('downloader');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setBooting(false), 650);
    return () => clearTimeout(t);
  }, []);

  const {
    tasks,
    enqueueDownload,
    pauseDownload,
    resumeDownload,
    cancelDownload,
    retryDownload,
    removeDownload,
    clearCompleted,
  } = useDownloadManager();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const activeDownloadsCount = tasks.filter(
    (t) => t.status === 'downloading' || t.status === 'preparing' || t.status === 'queued'
  ).length;

  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<InstagramFetchResponse | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [history, setHistory] = useState<DownloadHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setToast({ type, message });
  };

  const handleFetch = async (overrideUrl?: string) => {
    const targetUrl = (overrideUrl ?? url).trim();
    if (!targetUrl) return;

    setLoading(true);
    setError(null);

    try {
      const data = await fetchInstagramMedia(targetUrl);
      setResult(data);
      showToast('success', 'Media ready to download.');
    } catch (err: any) {
      const msg = err?.message || 'Failed to fetch media. Please check the URL and try again.';
      setError(msg);
      if (/too many requests|quota|rate limit/i.test(msg)) {
        setCooldown(60);
      }
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchFetch = async (urls: string[]) => {
    setLoading(true);
    setError(null);
    const allMedia: MediaItem[] = [];
    let lastUsername: string | undefined;

    for (const u of urls) {
      try {
        const res = await fetchInstagramMedia(u);
        allMedia.push(...res.media);
        if (res.username) lastUsername = res.username;
      } catch {
        // Continue queue on individual failure
      }
    }

    setLoading(false);
    if (allMedia.length === 0) {
      const msg = 'No media could be retrieved from the batch URLs.';
      setError(msg);
      showToast('error', msg);
      return;
    }

    setResult({
      success: true,
      contentType: 'carousel',
      username: lastUsername || 'batch',
      media: allMedia,
    });
    showToast('success', `Fetched ${allMedia.length} items from batch.`);
  };

  const handleImportHistory = (items: DownloadHistoryItem[]) => {
    const merged = [...items, ...history].slice(0, 20);
    setHistory(merged);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(merged));
    showToast('success', `Imported ${items.length} history items.`);
  };

  const handleDownloadTriggered = (item?: MediaItem) => {
    if (!result) return;
    const targetItem = item || result.media[0];
    const thumb = targetItem?.thumbnailToken
      ? `/api/download/${encodeURIComponent(targetItem.thumbnailToken)}?inline=1`
      : targetItem?.downloadToken
      ? `/api/download/${encodeURIComponent(targetItem.downloadToken)}?inline=1`
      : undefined;

    const entry: DownloadHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: url.trim(),
      contentType: result.contentType,
      username: result.username,
      thumbnail: thumb,
      downloadedAt: new Date().toISOString(),
    };

    const updated = [entry, ...history].slice(0, 12);
    setHistory(updated);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    showToast('success', 'Added to Downloads queue.');
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
    showToast('success', 'Download history cleared.');
  };

  const handleSelectHistoryUrl = (selectedUrl: string) => {
    setUrl(selectedUrl);
    setResult(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shared = params.get('url') || params.get('text') || '';
    const match = shared.match(/https?:\/\/(www\.)?instagram\.com\/[^\s]+/i);
    if (match) {
      setUrl(match[0]);
      handleFetch(match[0]);
      window.history.replaceState({}, '', '/');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div id="home" className="min-h-screen flex flex-col bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      {booting && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-white dark:bg-neutral-950">
          <div className="relative flex items-center justify-center">
            <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-violet-600/30 to-indigo-500/30 blur-xl animate-pulse" />
            <img
              src="/logo.jpg"
              alt="VYLO"
              className="relative w-20 h-20 rounded-2xl object-cover shadow-xl ring-1 ring-neutral-200 dark:ring-neutral-800"
            />
          </div>
          <div className="text-center space-y-1">
            <div className="flex items-center justify-center gap-1.5">
              <span className="font-bold tracking-tight text-2xl text-neutral-950 dark:text-white">
                VYLO
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-violet-100 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300">
                2.0
              </span>
            </div>
            <p className="font-handwritten text-xl text-violet-600 dark:text-violet-400">
              Save What You Love.
            </p>
          </div>
          <div className="w-40 h-1 rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
            <div className="h-full w-full bg-gradient-to-r from-violet-600 to-indigo-500 origin-left animate-[fade-up_0.6s_ease-out]" />
          </div>
        </div>
      )}
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onGoHome={() => {
          setResult(null);
          setError(null);
        }}
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        activeDownloadsCount={activeDownloadsCount}
        canInstall={Boolean(installPrompt)}
        onInstall={handleInstall}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-sm font-medium">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <main className="relative flex-1 px-4 sm:px-6 pt-14 sm:pt-20 pb-12 overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-24 -z-10 flex justify-center">
          <div className="h-80 w-[40rem] rounded-full bg-gradient-to-tr from-violet-400/35 via-fuchsia-300/25 to-indigo-400/35 dark:from-violet-900/40 dark:via-fuchsia-900/25 dark:to-indigo-900/40 blur-3xl animate-[float-orb_8s_ease-in-out_infinite]" />
        </div>

        {activeTab === 'downloads' ? (
          <DownloadsView
            tasks={tasks}
            onPause={pauseDownload}
            onResume={resumeDownload}
            onCancel={cancelDownload}
            onRetry={retryDownload}
            onRemove={removeDownload}
            onClearCompleted={clearCompleted}
            onBackToDownloader={() => setActiveTab('downloader')}
          />
        ) : !result ? (
          <div className="max-w-3xl mx-auto text-center space-y-7 animate-fade-up">
            <div className="space-y-3">
              <p className="font-handwritten text-2xl sm:text-3xl text-violet-600 dark:text-violet-400 tracking-wide">
                Save What You Love.
              </p>
              <h1 className="text-4xl sm:text-6xl font-light tracking-tight text-neutral-950 dark:text-white leading-[1.1] cursor-default">
                {'Everything worth saving.'.split('').map((char, idx) => (
                  <span key={idx} className="bubble-char">
                    {char === ' ' ? '\u00A0' : char}
                  </span>
                ))}{' '}
                <span className="font-handwritten text-5xl sm:text-7xl font-bold text-violet-600 dark:text-violet-400">
                  One place. Every platform.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto pt-1">
                Download Instagram Reels, Posts, Stories, and YouTube videos in just a few clicks.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {['Reels', 'Posts', 'Carousels', 'Stories', 'YouTube'].map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 rounded-full text-xs font-medium bg-neutral-100/80 dark:bg-neutral-900/80 border border-neutral-200/80 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 transition-transform hover:-translate-y-0.5"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <DownloaderCard
              url={url}
              onChangeUrl={setUrl}
              onFetch={(override) => handleFetch(override)}
              onBatchFetch={handleBatchFetch}
              loading={loading}
              onPasteError={(msg) => showToast('error', msg)}
            />

            {/* Bar Loader */}
            {loading && <BarLoader />}

            {/* Error State */}
            {error && !loading && (
              <div className="max-w-2xl mx-auto p-4 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {(() => {
                    const storyMatch = url.match(/instagram\.com\/stories\/([a-zA-Z0-9_.]+)/i);
                    if (!storyMatch) return null;
                    return (
                      <a
                        href={`https://www.instagram.com/${storyMatch[1]}/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-800 text-red-700 dark:text-red-200 text-xs font-semibold hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
                      >
                        Visit @{storyMatch[1]}
                      </a>
                    );
                  })()}
                  <button
                    onClick={() => handleFetch()}
                    disabled={cooldown > 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{cooldown > 0 ? `Wait ${cooldown}s` : 'Retry'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <ResultsView
            result={result}
            onBack={() => setResult(null)}
            onEnqueueDownload={enqueueDownload}
            onDownloadTriggered={handleDownloadTriggered}
          />
        )}

        <HistorySection
          history={history}
          onClearHistory={handleClearHistory}
          onSelectUrl={handleSelectHistoryUrl}
          onImportHistory={handleImportHistory}
        />
      </main>

      {/* Mobile Quick-Paste FAB */}
      {activeTab === 'downloader' && !result && (
        <button
          type="button"
          onClick={async () => {
            try {
              const text = await navigator.clipboard.readText();
              if (text) {
                const cleaned = cleanMediaUrl(text);
                setUrl(cleaned);
                handleFetch(cleaned);
              }
            } catch {
              showToast('error', 'Clipboard access denied.');
            }
          }}
          className="sm:hidden fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-violet-600 text-white text-xs font-semibold shadow-lg shadow-violet-600/30 active:scale-95 transition-transform cursor-pointer"
          aria-label="Quick Paste and Fetch"
        >
          <ClipboardPaste className="w-4 h-4" />
          <span>Paste</span>
        </button>
      )}

      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onGoDownloader={() => {
          setActiveTab('downloader');
          setResult(null);
        }}
        onGoDownloads={() => setActiveTab('downloads')}
        onToggleTheme={() => setDarkMode((p) => !p)}
        onClearHistory={handleClearHistory}
      />

      <footer className="border-t border-neutral-200/80 dark:border-neutral-800 py-6 px-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
        © {new Date().getFullYear()} VYLO — Save What You Love. Only download publicly accessible media you are authorized to save.
      </footer>
    </div>
  );
}

export default App;
