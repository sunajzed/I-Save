import { env } from '../config/env';
import { AppError, InstagramMediaProvider } from '../types/instagram';
import { RapidApiInstagramProvider } from './rapidApiProvider';

let cachedProvider: InstagramMediaProvider | null = null;

export function getMediaProvider(): InstagramMediaProvider {
  if (cachedProvider) {
    return cachedProvider;
  }

  switch (env.mediaProvider) {
    case 'rapidapi-instagram':
      cachedProvider = new RapidApiInstagramProvider();
      return cachedProvider;
    default:
      throw new AppError(
        `Unsupported media provider configured: ${env.mediaProvider}`,
        500,
        'PROVIDER_UNAVAILABLE'
      );
  }
}

export function setMediaProvider(provider: InstagramMediaProvider | null): void {
  cachedProvider = provider;
}
