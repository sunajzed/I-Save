import { useState, useRef, useCallback, useEffect } from 'react';

export type DownloadStatus =
  | 'queued'
  | 'preparing'
  | 'downloading'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface DownloadTask {
  id: string;
  url: string;
  filename: string;
  thumbnail?: string;
  contentType?: string;
  status: DownloadStatus;
  downloadedBytes: number;
  totalBytes: number;
  speedBps: number;
  etaSeconds: number | null;
  error?: string;
  createdAt: string;
}

const STORAGE_KEY = 'instaflux_downloads_v2';
const MAX_CONCURRENT = 3;

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatSpeed(bps: number): string {
  if (!bps || bps <= 0) return '—';
  return `${formatBytes(bps)}/s`;
}

export function formatEta(seconds: number | null): string {
  if (seconds === null || !isFinite(seconds) || seconds < 0) return '—';
  if (seconds < 60) return `${Math.ceil(seconds)}s left`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.ceil(seconds % 60);
  return `${mins}m ${secs}s left`;
}

export function useDownloadManager() {
  const [tasks, setTasks] = useState<DownloadTask[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed: DownloadTask[] = JSON.parse(saved);
      return parsed.map((t) =>
        t.status === 'downloading' || t.status === 'preparing' || t.status === 'queued'
          ? { ...t, status: 'failed', error: 'Interrupted by page reload.' }
          : t
      );
    } catch {
      return [];
    }
  });

  const controllersRef = useRef<Map<string, AbortController>>(new Map());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [tasks]);

  const updateTask = useCallback((id: string, patch: Partial<DownloadTask>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }, []);

  const runTask = useCallback(
    async (task: DownloadTask) => {
      const controller = new AbortController();
      controllersRef.current.set(task.id, controller);

      updateTask(task.id, {
        status: 'preparing',
        downloadedBytes: 0,
        totalBytes: 0,
        speedBps: 0,
        etaSeconds: null,
        error: undefined,
      });

      try {
        const response = await fetch(task.url, { signal: controller.signal });
        if (!response.ok) {
          throw new Error(`Server returned ${response.status}. Link may have expired.`);
        }

        const contentLength = response.headers.get('Content-Length');
        const totalBytes = contentLength ? parseInt(contentLength, 10) : 0;

        if (!response.body) {
          const blob = await response.blob();
          triggerSave(blob, task.filename);
          updateTask(task.id, {
            status: 'completed',
            downloadedBytes: blob.size,
            totalBytes: blob.size,
            speedBps: 0,
            etaSeconds: 0,
          });
          return;
        }

        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;
        const startTime = performance.now();
        let lastUiUpdate = startTime;

        updateTask(task.id, { status: 'downloading', totalBytes });

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.length;

            const now = performance.now();
            if (now - lastUiUpdate >= 120) {
              const elapsedSec = Math.max(0.1, (now - startTime) / 1000);
              const speedBps = received / elapsedSec;
              const etaSeconds =
                totalBytes > 0 && speedBps > 0 ? (totalBytes - received) / speedBps : null;

              updateTask(task.id, {
                status: 'downloading',
                downloadedBytes: received,
                totalBytes,
                speedBps,
                etaSeconds,
              });
              lastUiUpdate = now;
            }
          }
        }

        const blob = new Blob(chunks as BlobPart[], {
          type: response.headers.get('Content-Type') || 'application/octet-stream',
        });
        triggerSave(blob, task.filename);

        updateTask(task.id, {
          status: 'completed',
          downloadedBytes: received,
          totalBytes: totalBytes || received,
          speedBps: 0,
          etaSeconds: 0,
        });

        if (
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted' &&
          document.hidden
        ) {
          new Notification('INSTAFLUX Download Complete', {
            body: task.filename,
            icon: '/icon.svg',
          });
        }
      } catch (err: any) {
        if (err?.name === 'AbortError') {
          updateTask(task.id, { status: 'cancelled', speedBps: 0, etaSeconds: null });
        } else {
          updateTask(task.id, {
            status: 'failed',
            speedBps: 0,
            etaSeconds: null,
            error: err?.message || 'Download failed.',
          });
        }
      } finally {
        controllersRef.current.delete(task.id);
      }
    },
    [updateTask]
  );

  // Process queued tasks up to MAX_CONCURRENT
  useEffect(() => {
    const activeCount = tasks.filter(
      (t) => t.status === 'preparing' || t.status === 'downloading'
    ).length;
    if (activeCount >= MAX_CONCURRENT) return;

    const nextQueued = tasks.find((t) => t.status === 'queued');
    if (nextQueued) {
      runTask(nextQueued);
    }
  }, [tasks, runTask]);

  const enqueueDownload = useCallback(
    (item: { url: string; filename: string; thumbnail?: string; contentType?: string }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const newTask: DownloadTask = {
        id,
        url: item.url,
        filename: item.filename,
        thumbnail: item.thumbnail,
        contentType: item.contentType,
        status: 'queued',
        downloadedBytes: 0,
        totalBytes: 0,
        speedBps: 0,
        etaSeconds: null,
        createdAt: new Date().toISOString(),
      };
      setTasks((prev) => [newTask, ...prev]);
      return id;
    },
    []
  );

  const cancelDownload = useCallback((id: string) => {
    const controller = controllersRef.current.get(id);
    if (controller) {
      controller.abort();
    } else {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, status: 'cancelled' } : t))
      );
    }
  }, []);

  const retryDownload = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? { ...t, status: 'queued', downloadedBytes: 0, error: undefined }
          : t
      )
    );
  }, []);

  const removeDownload = useCallback((id: string) => {
    const controller = controllersRef.current.get(id);
    if (controller) controller.abort();
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setTasks((prev) =>
      prev.filter((t) => t.status !== 'completed' && t.status !== 'cancelled')
    );
  }, []);

  return {
    tasks,
    enqueueDownload,
    cancelDownload,
    retryDownload,
    removeDownload,
    clearCompleted,
  };
}

function triggerSave(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}
