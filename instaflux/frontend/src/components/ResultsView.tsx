import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Download,
  Film,
  Image as ImageIcon,
  Archive,
  CheckCircle2,
  User,
  Copy,
  Check,
  Maximize2,
  X,
  Share2,
  Loader2,
  QrCode,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { InstagramFetchResponse, MediaItem } from '../types/instagram';
import {
  downloadWithProgress,
  getDownloadUrl,
  getPreviewUrl,
} from '../services/api';

interface ResultsViewProps {
  result: InstagramFetchResponse;
  onBack: () => void;
  onDownloadTriggered: (item?: MediaItem) => void;
}

function formatDuration(seconds?: number): string | null {
  if (!seconds || seconds <= 0) return null;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ResultsView({
  result,
  onBack,
  onDownloadTriggered,
}: ResultsViewProps) {
  const isCarousel = result.contentType === 'carousel' || result.media.length > 1;
  const isProfile = result.contentType === 'profile' && result.profile;

  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(result.media.map((m) => m.id))
  );
  const [lightboxItem, setLightboxItem] = useState<MediaItem | null>(null);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [filenameMode, setFilenameMode] = useState<'default' | 'dated'>(() => {
    return localStorage.getItem('instaflux_fname') === 'dated' ? 'dated' : 'default';
  });
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxItem) {
          setLightboxItem(null);
        } else {
          onBack();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxItem, onBack]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const buildFilename = (idx: number, ext: string) => {
    const user = result.username || 'media';
    if (filenameMode === 'dated') {
      const date = new Date().toISOString().slice(0, 10);
      return `${user}_${date}_${idx + 1}.${ext}`;
    }
    return `instaflux_${user}_${idx + 1}.${ext}`;
  };

  const handleDownloadItem = async (item: MediaItem, idx: number) => {
    if (!item.downloadToken) return;
    const filename = buildFilename(idx, item.format);
    setDownloadingId(item.id);
    setProgress(0);
    try {
      await downloadWithProgress(
        getDownloadUrl(item.downloadToken),
        filename,
        setProgress
      );
      onDownloadTriggered(item);
    } finally {
      setDownloadingId(null);
      setProgress(null);
    }
  };

  const handleDownloadZip = async () => {
    if (!result.zipDownloadToken) return;
    const filename = `instaflux_${result.username || 'carousel'}.zip`;
    setDownloadingId('zip');
    setProgress(0);
    try {
      await downloadWithProgress(
        getDownloadUrl(result.zipDownloadToken),
        filename,
        setProgress
      );
      onDownloadTriggered();
    } finally {
      setDownloadingId(null);
      setProgress(null);
    }
  };

  const handleDownloadSelected = async () => {
    if (selectedIds.size === result.media.length && result.zipDownloadToken) {
      await handleDownloadZip();
      return;
    }
    const selected = result.media.filter((m) => selectedIds.has(m.id));
    for (let i = 0; i < selected.length; i++) {
      await handleDownloadItem(selected[i], i);
    }
  };

  const handleCopyCaption = async () => {
    if (!result.caption) return;
    await navigator.clipboard.writeText(result.caption);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `INSTAFLUX — @${result.username || 'instagram'}`,
        text: result.caption || 'Saved with INSTAFLUX',
        url: window.location.href,
      });
    } catch {
      // User cancelled share
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Downloader</span>
        </button>

        <div className="flex items-center gap-2.5">
          <select
            value={filenameMode}
            onChange={(e) => {
              const val = e.target.value === 'dated' ? 'dated' : 'default';
              setFilenameMode(val);
              localStorage.setItem('instaflux_fname', val);
            }}
            aria-label="Filename format"
            className="text-xs px-2.5 py-1.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-300 cursor-pointer"
          >
            <option value="default">instaflux_name</option>
            <option value="dated">@user_date</option>
          </select>
          {result.media[0]?.downloadToken && (
            <button
              onClick={() =>
                setQrUrl(`${window.location.origin}${getDownloadUrl(result.media[0].downloadToken!)}`)
              }
              className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
              title="QR Code for Mobile"
              aria-label="QR Code for Mobile"
            >
              <QrCode className="w-4 h-4" />
            </button>
          )}
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button
              onClick={handleNativeShare}
              className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
              title="Share"
              aria-label="Share"
            >
              <Share2 className="w-4 h-4" />
            </button>
          )}
          <span className="px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200">
            {result.contentType}
          </span>
          {result.username && (
            <span className="text-sm font-medium text-neutral-600 dark:text-neutral-400">
              @{result.username}
            </span>
          )}
        </div>
      </div>

      {/* Dedicated Profile Preview */}
      {isProfile && result.profile && (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <img
            src={
              result.media[0]?.downloadToken
                ? getPreviewUrl(result.media[0].downloadToken)
                : result.profile.profilePicUrl
            }
            alt={result.profile.username}
            className="w-28 h-28 rounded-full object-cover border border-neutral-200 dark:border-neutral-700 shrink-0"
          />
          <div className="flex-1 text-center sm:text-left space-y-2">
            <div className="flex items-center justify-center sm:justify-start gap-1.5">
              <h2 className="text-xl font-bold text-neutral-950 dark:text-white">
                {result.profile.fullName || `@${result.profile.username}`}
              </h2>
              {result.profile.isVerified && (
                <CheckCircle2 className="w-4 h-4 text-blue-500" aria-label="Verified" />
              )}
            </div>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              @{result.profile.username}
            </p>
            {result.profile.biography && (
              <p className="text-sm text-neutral-700 dark:text-neutral-300 max-w-xl">
                {result.profile.biography}
              </p>
            )}
          </div>
          {result.media[0]?.downloadToken && (
            <button
              onClick={() => handleDownloadItem(result.media[0], 0)}
              disabled={downloadingId !== null}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shrink-0 cursor-pointer"
            >
              <User className="w-4 h-4" />
              <span>Download Picture</span>
            </button>
          )}
        </div>
      )}

      {/* Carousel Selective & ZIP Download Bar */}
      {isCarousel && (
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-950 dark:text-white">
              {selectedIds.size} of {result.media.length} items selected
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Select slides below or download all as a ZIP archive.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadSelected}
              disabled={selectedIds.size === 0 || downloadingId !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-40 transition-colors cursor-pointer"
            >
              {downloadingId === 'zip' ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{progress !== null ? `${progress}%` : 'Zipping...'}</span>
                </>
              ) : (
                <>
                  <Archive className="w-4 h-4" />
                  <span>
                    {selectedIds.size === result.media.length
                      ? 'Download All (ZIP)'
                      : `Download Selected (${selectedIds.size})`}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Media Grid / Single Preview */}
      {!isProfile && (
        <div
          className={
            isCarousel
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
              : 'max-w-lg mx-auto'
          }
        >
          {result.media.map((item, idx) => {
            const durationText = formatDuration(item.duration);
            const previewSrc = item.downloadToken
              ? getPreviewUrl(item.downloadToken)
              : item.url;
            const isDownloading = downloadingId === item.id;

            return (
              <div
                key={item.id}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative bg-neutral-100 dark:bg-neutral-950 aspect-[4/5] max-h-[65vh] flex items-center justify-center overflow-hidden group">
                  {isCarousel && (
                    <input
                      type="checkbox"
                      checked={selectedIds.has(item.id)}
                      onChange={() => toggleSelect(item.id)}
                      aria-label={`Select item ${idx + 1}`}
                      className="absolute top-3 left-3 z-10 w-5 h-5 rounded accent-neutral-950 dark:accent-white cursor-pointer"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    className="absolute top-3 right-3 z-10 p-2 rounded-lg bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    aria-label="Fullscreen preview"
                    title="Fullscreen"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>

                  {item.type === 'video' ? (
                    <video
                      src={previewSrc}
                      poster={item.thumbnail}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={previewSrc}
                      alt={`Instagram media ${idx + 1}`}
                      onClick={() => setLightboxItem(item)}
                      className="w-full h-full object-contain cursor-zoom-in"
                    />
                  )}
                </div>

                <div className="p-4 flex flex-col gap-3 flex-1 justify-between">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="inline-flex items-center gap-1 font-medium text-neutral-800 dark:text-neutral-200 uppercase">
                      {item.type === 'video' ? (
                        <Film className="w-3.5 h-3.5" />
                      ) : (
                        <ImageIcon className="w-3.5 h-3.5" />
                      )}
                      {item.format}
                    </span>
                    <div className="flex items-center gap-2">
                      {item.quality && <span>{item.quality}</span>}
                      {durationText && <span>· {durationText}</span>}
                    </div>
                  </div>

                  {item.downloadToken && (
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => handleDownloadItem(item, idx)}
                        disabled={downloadingId !== null}
                        className="w-full h-10 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {isDownloading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>
                              {progress !== null ? `Downloading ${progress}%` : 'Downloading...'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Download className="w-4 h-4" />
                            <span>Download {item.format.toUpperCase()}</span>
                          </>
                        )}
                      </button>

                      {item.type === 'video' && item.thumbnailToken && (
                        <button
                          onClick={async () => {
                            if (!item.thumbnailToken) return;
                            setDownloadingId(`${item.id}-thumb`);
                            setProgress(0);
                            try {
                              await downloadWithProgress(
                                getDownloadUrl(item.thumbnailToken),
                                `instaflux_${result.username || 'media'}_${idx + 1}_thumb.jpg`,
                                setProgress
                              );
                              onDownloadTriggered(item);
                            } finally {
                              setDownloadingId(null);
                              setProgress(null);
                            }
                          }}
                          disabled={downloadingId !== null}
                          className="w-full h-9 rounded-xl border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium flex items-center justify-center gap-1.5 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Download Thumbnail (JPG)</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {result.caption && (
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
              Caption
            </p>
            <button
              onClick={handleCopyCaption}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white transition-colors cursor-pointer"
            >
              {copiedCaption ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Caption</span>
                </>
              )}
            </button>
          </div>
          <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line line-clamp-4">
            {result.caption}
          </p>
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <button
            onClick={() => setLightboxItem(null)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
            aria-label="Close fullscreen"
          >
            <X className="w-5 h-5" />
          </button>
          <div
            className="max-w-4xl max-h-[90vh] w-full flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {lightboxItem.type === 'video' ? (
              <video
                src={
                  lightboxItem.downloadToken
                    ? getPreviewUrl(lightboxItem.downloadToken)
                    : lightboxItem.url
                }
                controls
                autoPlay
                className="max-h-[90vh] max-w-full rounded-xl"
              />
            ) : (
              <img
                src={
                  lightboxItem.downloadToken
                    ? getPreviewUrl(lightboxItem.downloadToken)
                    : lightboxItem.url
                }
                alt="Fullscreen preview"
                className="max-h-[90vh] max-w-full object-contain rounded-xl"
              />
            )}
          </div>
        </div>
      )}

      {/* QR Code Modal for Mobile Transfer */}
      {qrUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setQrUrl(null)}
        >
          <div
            className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 max-w-xs w-full text-center space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-950 dark:text-white">
                Scan to Download
              </h3>
              <button
                onClick={() => setQrUrl(null)}
                className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-white p-4 rounded-xl inline-block">
              <QRCodeSVG value={qrUrl} size={180} />
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Scan with your phone camera to download directly to your mobile device.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
