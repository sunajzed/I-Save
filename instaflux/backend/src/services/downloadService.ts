import axios from 'axios';
import archiver from 'archiver';
import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { AppError, InstagramFetchResponse, MediaItem } from '../types/instagram';
import { isAllowedMediaUrl } from '../utils/urlParser';

interface SingleDownloadEntry {
  kind: 'single';
  url: string;
  filename: string;
  mimeType: string;
  expiresAt: number;
}

interface ZipDownloadEntry {
  kind: 'zip';
  items: { url: string; filename: string }[];
  zipFilename: string;
  expiresAt: number;
}

type DownloadEntry = SingleDownloadEntry | ZipDownloadEntry;

const TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
const downloadRegistry = new Map<string, DownloadEntry>();

// Periodic cleanup of expired download tokens
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [token, entry] of downloadRegistry.entries()) {
    if (entry.expiresAt <= now) {
      downloadRegistry.delete(token);
    }
  }
}, 5 * 60 * 1000);
cleanupTimer.unref();

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9_.-]/g, '_').slice(0, 80);
}

export function registerDownloads(result: InstagramFetchResponse): InstagramFetchResponse {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const userPrefix = sanitizeFilename(result.username || 'instagram');

  const enrichedMedia: MediaItem[] = result.media.map((item, idx) => {
    const token = uuidv4();
    const ext = item.format === 'mp4' ? 'mp4' : 'jpg';
    const mimeType = item.format === 'mp4' ? 'video/mp4' : 'image/jpeg';
    const filename = `instaflux_${userPrefix}_${idx + 1}.${ext}`;

    downloadRegistry.set(token, {
      kind: 'single',
      url: item.url,
      filename,
      mimeType,
      expiresAt,
    });

    let thumbnailToken: string | undefined;
    if (item.type === 'video' && item.thumbnail) {
      thumbnailToken = uuidv4();
      downloadRegistry.set(thumbnailToken, {
        kind: 'single',
        url: item.thumbnail,
        filename: `instaflux_${userPrefix}_${idx + 1}_thumb.jpg`,
        mimeType: 'image/jpeg',
        expiresAt,
      });
    }

    return {
      ...item,
      downloadToken: token,
      thumbnailToken,
    };
  });

  let zipDownloadToken: string | undefined;
  if (enrichedMedia.length > 1) {
    zipDownloadToken = uuidv4();
    downloadRegistry.set(zipDownloadToken, {
      kind: 'zip',
      items: enrichedMedia.map((m, idx) => ({
        url: m.url,
        filename: `${userPrefix}_${idx + 1}.${m.format === 'mp4' ? 'mp4' : 'jpg'}`,
      })),
      zipFilename: `instaflux_${userPrefix}_carousel.zip`,
      expiresAt,
    });
  }

  return {
    ...result,
    media: enrichedMedia,
    zipDownloadToken,
  };
}

export async function streamDownloadByToken(
  token: string,
  res: Response,
  inline = false
): Promise<void> {
  const entry = downloadRegistry.get(token);
  if (!entry) {
    throw new AppError(
      'Download link has expired or is invalid. Please fetch the media again.',
      404,
      'MEDIA_UNAVAILABLE'
    );
  }

  if (entry.expiresAt <= Date.now()) {
    downloadRegistry.delete(token);
    throw new AppError(
      'Download link has expired. Please fetch the media again.',
      410,
      'MEDIA_UNAVAILABLE'
    );
  }

  if (entry.kind === 'single') {
    if (!isAllowedMediaUrl(entry.url)) {
      throw new AppError('Blocked untrusted media destination.', 403, 'UNSUPPORTED_URL');
    }

    try {
      const upstream = await axios.get(entry.url, {
        responseType: 'stream',
        timeout: 20000,
      });

      if (!inline) {
        res.setHeader('Content-Disposition', `attachment; filename="${entry.filename}"`);
      }
      res.setHeader('Content-Type', String(upstream.headers['content-type'] || entry.mimeType));
      if (upstream.headers['content-length']) {
        res.setHeader('Content-Length', String(upstream.headers['content-length']));
      }
      res.setHeader('Cache-Control', 'no-store');

      upstream.data.on('error', () => {
        if (!res.headersSent) {
          res.status(502).json({ success: false, error: 'Download interrupted.', code: 'DOWNLOAD_INTERRUPTED' });
        } else {
          res.end();
        }
      });

      upstream.data.pipe(res);
    } catch {
      throw new AppError(
        'Failed to download media from source. The provider URL may have expired.',
        502,
        'DOWNLOAD_INTERRUPTED'
      );
    }
    return;
  }

  // ZIP archive for multiple items
  for (const item of entry.items) {
    if (!isAllowedMediaUrl(item.url)) {
      throw new AppError('Blocked untrusted media destination.', 403, 'UNSUPPORTED_URL');
    }
  }

  res.setHeader('Content-Disposition', `attachment; filename="${entry.zipFilename}"`);
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Cache-Control', 'no-store');

  const archive = (archiver as unknown as (format: string, options?: object) => archiver.Archiver)('zip', {
    zlib: { level: 6 },
  });
  archive.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: 'Failed to create ZIP archive.', code: 'STORAGE_FAILURE' });
    } else {
      res.end();
    }
  });

  archive.pipe(res);

  for (const item of entry.items) {
    try {
      const upstream = await axios.get(item.url, {
        responseType: 'stream',
        timeout: 20000,
      });
      archive.append(upstream.data, { name: item.filename });
    } catch {
      // Skip failed individual item in ZIP rather than crashing the whole stream
    }
  }

  await archive.finalize();
}

export function clearDownloadRegistry(): void {
  downloadRegistry.clear();
}
