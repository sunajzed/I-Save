import { Router, Request, Response, NextFunction } from 'express';
import { getMediaProvider } from '../providers/providerFactory';
import { registerDownloads } from '../services/downloadService';
import { parseInstagramUrl } from '../utils/urlParser';

const router = Router();
const CACHE_TTL_MS = 5 * 60 * 1000;
const responseCache = new Map<string, { data: any; expiresAt: number }>();

async function handleFetch(
  req: Request,
  res: Response,
  next: NextFunction,
  forcedType?: 'reel' | 'post' | 'carousel' | 'story' | 'profile'
): Promise<void> {
  try {
    const { url } = req.body as { url?: string };
    const parsed = parseInstagramUrl(url || '');
    const targetType = forcedType || parsed.contentType;
    const cacheKey = `${targetType}:${parsed.normalizedUrl}`;
    const cached = responseCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(registerDownloads(cached.data));
      return;
    }

    const provider = getMediaProvider();

    let result;
    switch (targetType) {
      case 'reel':
        result = await provider.fetchReel(parsed.normalizedUrl, parsed.shortcode);
        break;
      case 'post':
        result = await provider.fetchPost(parsed.normalizedUrl, parsed.shortcode);
        break;
      case 'carousel':
        result = await provider.fetchCarousel(parsed.normalizedUrl, parsed.shortcode);
        break;
      case 'story':
        result = await provider.fetchStory(parsed.normalizedUrl, parsed.username, parsed.storyId);
        break;
      case 'profile':
        result = await provider.fetchProfile(parsed.normalizedUrl, parsed.username);
        break;
      case 'youtube':
        result = await provider.fetchReel(parsed.normalizedUrl);
        break;
    }

    responseCache.set(cacheKey, { data: result, expiresAt: Date.now() + CACHE_TTL_MS });
    const enriched = registerDownloads(result);
    res.json(enriched);
  } catch (err) {
    next(err);
  }
}

router.post('/fetch', (req, res, next) => handleFetch(req, res, next));
router.post('/reel', (req, res, next) => handleFetch(req, res, next, 'reel'));
router.post('/post', (req, res, next) => handleFetch(req, res, next, 'post'));
router.post('/carousel', (req, res, next) => handleFetch(req, res, next, 'carousel'));
router.post('/story', (req, res, next) => handleFetch(req, res, next, 'story'));
router.post('/profile', (req, res, next) => handleFetch(req, res, next, 'profile'));

export default router;
