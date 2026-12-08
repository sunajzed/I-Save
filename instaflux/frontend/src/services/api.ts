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

export function detectInstagramUrlType(url: string): InstagramContentType | null {
  const trimmed = url.trim().toLowerCase();
  if (!trimmed.includes('instagram.com') && !trimmed.includes('instagr.am')) {
    return null;
  }
  if (/\/(reel|reels)\//.test(trimmed)) return 'reel';
  if (/\/(p|tv)\//.test(trimmed)) return 'post';
  if (/\/stories\//.test(trimmed)) return 'story';
  if (/instagram\.com\/[a-z0-9_.]+\/?(\?.*)?$/.test(trimmed)) return 'profile';
  return null;
}
