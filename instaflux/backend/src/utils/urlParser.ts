import { AppError, ParsedInstagramUrl } from '../types/instagram';

const ALLOWED_INSTAGRAM_HOSTS = new Set([
  'instagram.com',
  'www.instagram.com',
  'm.instagram.com',
  'instagr.am',
  'www.instagr.am',
]);

const ALLOWED_YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
]);

const RESERVED_PATHS = new Set([
  'explore',
  'accounts',
  'direct',
  'directory',
  'about',
  'legal',
  'privacy',
  'terms',
  'help',
  'developer',
  'api',
  'static',
  'p',
  'reel',
  'reels',
  'tv',
  'stories',
]);

/**
 * Validates and parses an Instagram URL into its content type and identifiers.
 */
export function parseInstagramUrl(rawUrl: string): ParsedInstagramUrl {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new AppError('Please provide a valid Instagram URL.', 400, 'INVALID_URL');
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    throw new AppError('URL is too long.', 400, 'INVALID_URL');
  }

  // Support @username shorthand for Instagram profiles
  if (/^@[a-zA-Z0-9_.]{1,30}$/.test(trimmed)) {
    const username = sanitizeIdentifier(trimmed.slice(1));
    return {
      originalUrl: rawUrl,
      normalizedUrl: `https://www.instagram.com/${username}`,
      contentType: 'profile',
      username,
    };
  }

  let parsed: URL;
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    parsed = new URL(withProtocol);
  } catch {
    throw new AppError('Invalid URL format. Please enter a valid Instagram link.', 400, 'INVALID_URL');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new AppError('Only HTTP/HTTPS URLs are supported.', 400, 'INVALID_URL');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (ALLOWED_YOUTUBE_HOSTS.has(hostname)) {
    return {
      originalUrl: rawUrl,
      normalizedUrl: parsed.toString(),
      contentType: 'youtube',
    };
  }

  if (!ALLOWED_INSTAGRAM_HOSTS.has(hostname)) {
    throw new AppError(
      'Only official Instagram or YouTube URLs are supported.',
      400,
      'UNSUPPORTED_URL'
    );
  }

  // Normalize to https://www.instagram.com
  const pathname = parsed.pathname.replace(/\/+$/, '');
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    throw new AppError(
      'Please paste a specific Reel, Post, Story, or Profile URL.',
      400,
      'UNSUPPORTED_URL'
    );
  }

  const normalizedUrl = `https://www.instagram.com${pathname}`;

  // 1. Reel: /reel/<shortcode> or /reels/<shortcode>
  if ((segments[0] === 'reel' || segments[0] === 'reels') && segments[1]) {
    const shortcode = sanitizeIdentifier(segments[1]);
    return {
      originalUrl: rawUrl,
      normalizedUrl,
      contentType: 'reel',
      shortcode,
    };
  }

  // 2. Post or IGTV: /p/<shortcode> or /tv/<shortcode>
  if ((segments[0] === 'p' || segments[0] === 'tv') && segments[1]) {
    const shortcode = sanitizeIdentifier(segments[1]);
    return {
      originalUrl: rawUrl,
      normalizedUrl,
      contentType: 'post',
      shortcode,
    };
  }

  // 3. Story: /stories/<username>/<storyId?>
  if (segments[0] === 'stories' && segments[1]) {
    const username = sanitizeIdentifier(segments[1]);
    const storyId = segments[2] ? sanitizeIdentifier(segments[2]) : undefined;
    return {
      originalUrl: rawUrl,
      normalizedUrl,
      contentType: 'story',
      username,
      storyId,
    };
  }

  // 4. Profile: /<username>
  if (segments.length === 1 && !RESERVED_PATHS.has(segments[0].toLowerCase())) {
    const username = sanitizeIdentifier(segments[0]);
    return {
      originalUrl: rawUrl,
      normalizedUrl,
      contentType: 'profile',
      username,
    };
  }

  throw new AppError(
    'This Instagram URL format is not supported. Supported: Reels, Posts, Carousels, Stories, and Profiles.',
    400,
    'UNSUPPORTED_URL'
  );
}

function sanitizeIdentifier(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_.-]/g, '');
  if (!cleaned) {
    throw new AppError('Invalid Instagram identifier in URL.', 400, 'INVALID_URL');
  }
  return cleaned;
}

/**
 * Validates that a media download URL points to an allowed external CDN
 * and not an internal/private network address (SSRF protection).
 */
export function isAllowedMediaUrl(mediaUrl: string): boolean {
  try {
    const parsed = new URL(mediaUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    const host = parsed.hostname.toLowerCase();

    // Block localhost and private IP ranges
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }

    // Allow Instagram / Facebook / YouTube CDN domains
    return (
      host.endsWith('.cdninstagram.com') ||
      host === 'cdninstagram.com' ||
      host.endsWith('.fbcdn.net') ||
      host.endsWith('.instagram.com') ||
      host.endsWith('.googlevideo.com') ||
      host.endsWith('.ytimg.com')
    );
  } catch {
    return false;
  }
}
