import {
  ArrowLeft,
  Download,
  Film,
  Image as ImageIcon,
  Archive,
  CheckCircle2,
  User,
} from 'lucide-react';
import type { InstagramFetchResponse, MediaItem } from '../types/instagram';
import { getDownloadUrl, getPreviewUrl } from '../services/api';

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

export function ResultsView({ result, onBack, onDownloadTriggered }: ResultsViewProps) {
  const isCarousel = result.contentType === 'carousel' || result.media.length > 1;
  const isProfile = result.contentType === 'profile' && result.profile;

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
            src={result.profile.profilePicUrl}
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
            <div className="flex items-center justify-center sm:justify-start gap-5 pt-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              {result.profile.postsCount !== undefined && (
                <span>
                  <strong className="text-neutral-950 dark:text-white">
                    {result.profile.postsCount.toLocaleString()}
                  </strong>{' '}
                  posts
                </span>
              )}
              {result.profile.followersCount !== undefined && (
                <span>
                  <strong className="text-neutral-950 dark:text-white">
                    {result.profile.followersCount.toLocaleString()}
                  </strong>{' '}
                  followers
                </span>
              )}
              {result.profile.followingCount !== undefined && (
                <span>
                  <strong className="text-neutral-950 dark:text-white">
                    {result.profile.followingCount.toLocaleString()}
                  </strong>{' '}
                  following
                </span>
              )}
            </div>
          </div>
          {result.media[0]?.downloadToken && (
            <a
              href={getDownloadUrl(result.media[0].downloadToken)}
              download
              onClick={() => onDownloadTriggered(result.media[0])}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shrink-0"
            >
              <User className="w-4 h-4" />
              <span>Download Picture</span>
            </a>
          )}
        </div>
      )}

      {/* Carousel Download All Bar */}
      {isCarousel && result.zipDownloadToken && (
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-neutral-950 dark:text-white">
              {result.media.length} media items found
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Download individually below or save all as a ZIP archive.
            </p>
          </div>
          <a
            href={getDownloadUrl(result.zipDownloadToken)}
            download
            onClick={() => onDownloadTriggered()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
          >
            <Archive className="w-4 h-4" />
            <span>Download All (ZIP)</span>
          </a>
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
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="relative bg-neutral-100 dark:bg-neutral-950 aspect-[4/5] max-h-[65vh] flex items-center justify-center overflow-hidden">
                  {item.type === 'video' ? (
                    <video
                      src={item.downloadToken ? getPreviewUrl(item.downloadToken) : item.url}
                      poster={item.thumbnail}
                      controls
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    <img
                      src={item.downloadToken ? getPreviewUrl(item.downloadToken) : item.url}
                      alt={`Instagram media ${idx + 1}`}
                      className="w-full h-full object-contain"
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
                    <a
                      href={getDownloadUrl(item.downloadToken)}
                      download
                      onClick={() => onDownloadTriggered(item)}
                      className="w-full h-10 rounded-xl bg-neutral-950 dark:bg-white text-white dark:text-neutral-950 text-sm font-semibold flex items-center justify-center gap-2 hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download {item.format.toUpperCase()}</span>
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {result.caption && (
        <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-1">
            Caption
          </p>
          <p className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-line line-clamp-4">
            {result.caption}
          </p>
        </div>
      )}
    </div>
  );
}
