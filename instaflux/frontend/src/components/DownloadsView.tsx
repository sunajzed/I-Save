import {
  CheckCircle2,
  AlertCircle,
  Clock,
  Loader2,
  X,
  RotateCcw,
  Trash2,
  ArrowLeft,
  Download,
  Pause,
  Play,
} from 'lucide-react';
import {
  formatBytes,
  formatEta,
  formatSpeed,
  type DownloadTask,
} from '../hooks/useDownloadManager';

interface DownloadsViewProps {
  tasks: DownloadTask[];
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearCompleted: () => void;
  onBackToDownloader: () => void;
}

function DownloadCard({
  task,
  onPause,
  onResume,
  onCancel,
  onRetry,
  onRemove,
}: {
  task: DownloadTask;
  onPause: (id: string) => void;
  onResume: (id: string) => void;
  onCancel: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const percent =
    task.totalBytes > 0
      ? Math.min(100, Math.round((task.downloadedBytes / task.totalBytes) * 100))
      : task.status === 'completed'
      ? 100
      : 0;

  const isActive = task.status === 'downloading' || task.status === 'preparing';

  return (
    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 flex items-start gap-4 transition-all hover:border-neutral-300 dark:hover:border-neutral-700">
      {task.thumbnail ? (
        <img
          src={task.thumbnail}
          alt={task.filename}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
          className="w-14 h-14 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800 shrink-0"
        />
      ) : task.filename.toLowerCase().endsWith('.mp4') ? (
        <video
          src={`${task.url}?inline=1#t=0.1`}
          muted
          playsInline
          preload="metadata"
          className="w-14 h-14 rounded-xl object-cover bg-neutral-100 dark:bg-neutral-800 shrink-0"
        />
      ) : (
        <div className="w-14 h-14 rounded-xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-neutral-400 shrink-0">
          <Download className="w-5 h-5" />
        </div>
      )}

      <div className="flex-1 min-w-0 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-950 dark:text-white truncate">
              {task.filename}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              <span className="capitalize font-medium">
                {task.status === 'preparing' ? 'Preparing...' : task.status}
              </span>
              {task.totalBytes > 0 ? (
                <span>
                  · {formatBytes(task.downloadedBytes)} / {formatBytes(task.totalBytes)} (
                  {percent}%)
                </span>
              ) : task.downloadedBytes > 0 ? (
                <span>· {formatBytes(task.downloadedBytes)}</span>
              ) : null}
              {task.status === 'downloading' && (
                <>
                  <span>· {formatSpeed(task.speedBps)}</span>
                  <span>· {formatEta(task.etaSeconds)}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isActive && (
              <button
                onClick={() => onPause(task.id)}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Pause"
                aria-label="Pause download"
              >
                <Pause className="w-4 h-4" />
              </button>
            )}
            {task.status === 'paused' && (
              <button
                onClick={() => onResume(task.id)}
                className="p-1.5 rounded-lg text-violet-600 dark:text-violet-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Resume"
                aria-label="Resume download"
              >
                <Play className="w-4 h-4" />
              </button>
            )}
            {(isActive || task.status === 'queued' || task.status === 'paused') && (
              <button
                onClick={() => onCancel(task.id)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Cancel"
                aria-label="Cancel download"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            {(task.status === 'failed' || task.status === 'cancelled') && (
              <button
                onClick={() => onRetry(task.id)}
                className="p-1.5 rounded-lg text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Retry"
                aria-label="Retry download"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
            {!isActive && (
              <button
                onClick={() => onRemove(task.id)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                title="Remove"
                aria-label="Remove download"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Progress Bar */}
        {(isActive || task.status === 'queued') && (
          <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
            <div
              style={{ width: `${task.status === 'preparing' ? 15 : percent}%` }}
              className={`h-full rounded-full transition-all duration-200 ${
                task.status === 'preparing'
                  ? 'bg-violet-400 dark:bg-violet-500 animate-pulse'
                  : 'bg-violet-600 dark:bg-violet-500'
              }`}
            />
          </div>
        )}

        {task.error && (
          <p className="text-xs text-red-600 dark:text-red-400">{task.error}</p>
        )}
      </div>
    </div>
  );
}

export function DownloadsView({
  tasks,
  onPause,
  onResume,
  onCancel,
  onRetry,
  onRemove,
  onClearCompleted,
  onBackToDownloader,
}: DownloadsViewProps) {
  const active = tasks.filter(
    (t) => t.status === 'downloading' || t.status === 'preparing' || t.status === 'paused'
  );
  const queued = tasks.filter((t) => t.status === 'queued');
  const completed = tasks.filter((t) => t.status === 'completed');
  const failed = tasks.filter(
    (t) => t.status === 'failed' || t.status === 'cancelled'
  );

  const sections = [
    {
      title: 'Active Downloads',
      icon: <Loader2 className="w-4 h-4 animate-spin text-neutral-950 dark:text-white" />,
      items: active,
    },
    {
      title: 'Queued Downloads',
      icon: <Clock className="w-4 h-4 text-amber-500" />,
      items: queued,
    },
    {
      title: 'Completed Downloads',
      icon: <CheckCircle2 className="w-4 h-4 text-emerald-500" />,
      items: completed,
    },
    {
      title: 'Failed & Cancelled',
      icon: <AlertCircle className="w-4 h-4 text-red-500" />,
      items: failed,
    },
  ];

  return (
    <div className="w-full max-w-3xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDownloader}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-800 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Downloader</span>
          </button>
          <h2 className="text-xl font-bold tracking-tight text-neutral-950 dark:text-white">
            Downloads
          </h2>
        </div>

        {(completed.length > 0 || failed.length > 0) && (
          <button
            onClick={onClearCompleted}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Finished</span>
          </button>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-12 text-center space-y-3">
          <Download className="w-8 h-8 mx-auto text-neutral-300 dark:text-neutral-700" />
          <p className="text-sm font-medium text-neutral-700 dark:text-neutral-300">
            No downloads yet
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400">
            Fetch any Instagram or YouTube link to start downloading.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {sections.map(
            (section) =>
              section.items.length > 0 && (
                <div key={section.title} className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    {section.icon}
                    <span>
                      {section.title} ({section.items.length})
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {section.items.map((task) => (
                      <DownloadCard
                        key={task.id}
                        task={task}
                        onPause={onPause}
                        onResume={onResume}
                        onCancel={onCancel}
                        onRetry={onRetry}
                        onRemove={onRemove}
                      />
                    ))}
                  </div>
                </div>
              )
          )}
        </div>
      )}
    </div>
  );
}
