import type { InstagramContentType, InstagramFetchResponse } from '../types/instagram';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function fetchInstagramMedia(url: string): Promise<InstagramFetchResponse> {
  const response = await fetch(`${API_BASE}/api/instagram/fetch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  const data = await response.json().catch(() => ({
    success: false,
    error: 'Invalid response from server.',
  }));

  if (!response.ok || !data.success) {
    throw new Error(data.error || 'Failed to fetch Instagram media.');
  }

  return data as InstagramFetchResponse;
}

export function getDownloadUrl(token: string): string {
  return `${API_BASE}/api/download/${encodeURIComponent(token)}`;
}

export function getPreviewUrl(token: string): string {
  return `${API_BASE}/api/download/${encodeURIComponent(token)}?inline=1`;
}

export async function downloadWithProgress(
  url: string,
  filename: string,
  onProgress: (percent: number | null) => void
): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Download failed. Please try fetching again.');
  }

  const contentLength = response.headers.get('Content-Length');
  const total = contentLength ? parseInt(contentLength, 10) : 0;

  if (!response.body) {
    const blob = await response.blob();
    triggerBlobDownload(blob, filename);
    onProgress(100);
    return;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.length;
      if (total > 0) {
        onProgress(Math.min(100, Math.round((received / total) * 100)));
      } else {
        onProgress(null);
      }
    }
  }

  const blob = new Blob(chunks as BlobPart[], {
    type: response.headers.get('Content-Type') || 'application/octet-stream',
  });
  triggerBlobDownload(blob, filename);
  onProgress(100);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
}

export function cleanMediaUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    ['igsh', 'igshid', 'utm_source', 'utm_medium', 'utm_campaign', 'si'].forEach((p) =>
      parsed.searchParams.delete(p)
    );
    return parsed.toString();
  } catch {
    return rawUrl.trim();
  }
}

export function detectInstagramUrlType(url: string): InstagramContentType | null {
  const trimmed = url.trim().toLowerCase();
  if (trimmed.includes('youtube.com') || trimmed.includes('youtu.be')) {
    return 'youtube';
  }
  if (!trimmed.includes('instagram.com') && !trimmed.includes('instagr.am')) {
    return null;
  }
  if (/\/(reel|reels)\//.test(trimmed)) return 'reel';
  if (/\/(p|tv)\//.test(trimmed)) return 'post';
  if (/\/stories\//.test(trimmed)) return 'story';
  if (/instagram\.com\/[a-z0-9_.]+\/?(\?.*)?$/.test(trimmed)) return 'profile';
  return null;
}
