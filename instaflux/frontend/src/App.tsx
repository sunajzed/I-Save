import { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Header } from './components/Header';
import { DownloaderCard } from './components/DownloaderCard';
import { ResultsView } from './components/ResultsView';
import { HistorySection } from './components/HistorySection';
import { fetchInstagramMedia } from './services/api';
import type {
  DownloadHistoryItem,
  InstagramFetchResponse,
  MediaItem,
} from './types/instagram';

const HISTORY_KEY = 'instaflux_history';
const THEME_KEY = 'instaflux_theme';
const AUTOFETCH_KEY = 'instaflux_autofetch';

export function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'dark';
  });

  const [autoFetch, setAutoFetch] = useState<boolean>(() => {
    return localStorage.getItem(AUTOFETCH_KEY) !== 'false';
  });

  const [installPrompt, setInstallPrompt] = useState<any>(null);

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

  const handleToggleAutoFetch = () => {
    setAutoFetch((prev) => {
      const next = !prev;
      localStorage.setItem(AUTOFETCH_KEY, String(next));
      return next;
    });
  };

  return () => clearTimeout(timer);
  }, [toast]);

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
      showToast('error', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTriggered = (item?: MediaItem) => {
    if (!result) return;
    const entry: DownloadHistoryItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      url: url.trim(),
      contentType: result.contentType,
      username: result.username,
      thumbnail: item?.thumbnail || result.media[0]?.thumbnail || result.profile?.profilePicUrl,
      downloadedAt: new Date().toISOString(),
    };

    const updated = [entry, ...history].slice(0, 12);
    setHistory(updated);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    showToast('success', 'Download started.');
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

  const handleToggleAutoFetch = () => {
    setAutoFetch((prev) => {
      const next = !prev;
      localStorage.setItem(AUTOFETCH_KEY, String(next));
      return next;
    });
  };

  return (
    <div id="home" className="min-h-screen flex flex-col bg-white dark:bg-neutral-950 text-neutral-950 dark:text-neutral-50">
      <Header
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((prev) => !prev)}
        onGoHome={() => {
          setResult(null);
          setError(null);
        }}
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
          <div className="h-72 w-[36rem] rounded-full bg-gradient-to-tr from-rose-200/40 via-amber-100/30 to-indigo-200/40 dark:from-rose-950/30 dark:via-amber-950/20 dark:to-indigo-950/30 blur-3xl" />
        </div>

        {!result ? (
          <div className="max-w-3xl mx-auto text-center space-y-7">
            <div className="space-y-3">
              <p className="font-handwritten text-2xl sm:text-3xl text-rose-600 dark:text-rose-400 tracking-wide">
                Save What You Love.
              </p>
              <h1 className="text-4xl sm:text-6xl font-bold tracking-tight text-neutral-950 dark:text-white leading-[1.1]">
                Everything You Love.{' '}
                <span className="font-handwritten text-5xl sm:text-7xl font-bold text-neutral-800 dark:text-neutral-200">
                  Ready to Save.
                </span>
              </h1>
              <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-xl mx-auto pt-1">
                Download Instagram Reels, Posts, Stories, and more in just a few clicks.
              </p>
            </div>

            <DownloaderCard
              url={url}
              onChangeUrl={setUrl}
              onFetch={(override) => handleFetch(override)}
              loading={loading}
              onPasteError={(msg) => showToast('error', msg)}
              autoFetch={autoFetch}
              onToggleAutoFetch={handleToggleAutoFetch}
            />

            {/* Loading Skeleton */}
            {loading && (
              <div className="max-w-lg mx-auto mt-8 p-6 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 animate-pulse space-y-4">
                <div className="h-64 bg-neutral-200 dark:bg-neutral-800 rounded-xl" />
                <div className="h-10 bg-neutral-200 dark:bg-neutral-800 rounded-xl" />
              </div>
            )}

            {/* Error State */}
            {error && !loading && (
              <div className="max-w-2xl mx-auto p-4 rounded-2xl border border-red-200 dark:border-red-900/50 bg-red-50 dark:bg-red-950/30 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-300">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
                <button
                  onClick={() => handleFetch()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Retry</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <ResultsView
            result={result}
            onBack={() => setResult(null)}
            onDownloadTriggered={handleDownloadTriggered}
          />
        )}

        <HistorySection
          history={history}
          onClearHistory={handleClearHistory}
          onSelectUrl={handleSelectHistoryUrl}
        />
      </main>

      <footer className="border-t border-neutral-200/80 dark:border-neutral-800 py-6 px-4 text-center text-xs text-neutral-500 dark:text-neutral-400">
        © {new Date().getFullYear()} INSTAFLUX — Save What You Love. Only download publicly accessible media you are authorized to save.
      </footer>
    </div>
  );
}

export default App;
