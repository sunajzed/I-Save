import axios, { AxiosError, AxiosInstance } from 'axios';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import {
  AppError,
  InstagramFetchResponse,
  InstagramMediaProvider,
  MediaItem,
  ProviderCapabilities,
} from '../types/instagram';

export class RapidApiInstagramProvider implements InstagramMediaProvider {
  public readonly capabilities: ProviderCapabilities = {
    name: 'rapidapi-instagram',
    supportsReel: true,
    supportsPost: true,
    supportsCarousel: true,
    supportsStory: true,
    supportsProfile: true,
    supportsProfilePicture: true,
  };

  private client: AxiosInstance;

  constructor(apiKey?: string, baseUrl?: string) {
    const resolvedKey = apiKey ?? env.mediaProviderApiKey;
    const resolvedBaseUrl = baseUrl ?? env.mediaProviderBaseUrl;
    const host = new URL(resolvedBaseUrl).hostname;

    this.client = axios.create({
      baseURL: resolvedBaseUrl,
      timeout: env.requestTimeoutMs,
      headers: {
        'X-RapidAPI-Key': resolvedKey,
        'X-RapidAPI-Host': host,
      },
    });
  }

  private ensureConfigured(): void {
    if (!env.mediaProviderApiKey || env.mediaProviderApiKey === 'your_rapidapi_key_here') {
      throw new AppError(
        'Media provider API key is not configured. Please set MEDIA_PROVIDER_API_KEY in the backend environment.',
        503,
        'MISSING_API_KEY'
      );
    }
  }

  private handleProviderError(error: unknown): never {
    if (error instanceof AppError) {
      throw error;
    }

    if (axios.isAxiosError(error)) {
      const axiosErr = error as AxiosError<{ message?: string; detail?: string }>;
      if (axiosErr.code === 'ECONNABORTED' || axiosErr.code === 'ETIMEDOUT') {
        throw new AppError('The media provider timed out. Please try again.', 504, 'NETWORK_TIMEOUT');
      }

      const status = axiosErr.response?.status;
      const msg = axiosErr.response?.data?.message || axiosErr.response?.data?.detail || '';

      if (status === 401 || status === 403) {
        throw new AppError(
          'Invalid media provider credentials. Please check your API key.',
          502,
          'INVALID_CREDENTIALS'
        );
      }
      if (status === 429) {
        throw new AppError(
          'Media provider API quota exceeded. Please try again later.',
          429,
          'API_QUOTA_EXCEEDED'
        );
      }
      if (status === 404 || /not found|deleted|expired|unavailable/i.test(msg)) {
        if (/expired|story/i.test(msg)) {
          throw new AppError(
            'This story has expired and is no longer available for download.',
            404,
            'EXPIRED_STORY'
          );
        }
        throw new AppError(
          msg || 'This content could not be found. It may have been deleted or the link is incorrect.',
          404,
          'DELETED_CONTENT'
        );
      }
      if (/private/i.test(msg)) {
        throw new AppError(
          'This account is private. INSTAFLUX only supports publicly accessible media.',
          403,
          'PRIVATE_ACCOUNT'
        );
      }
      if (/fetch\.failed/i.test(msg)) {
        throw new AppError(
          'This content has expired, is private, or is no longer available.',
          404,
          'EXPIRED_STORY'
        );
      }
      if (msg) {
        throw new AppError(msg, status || 400, 'MEDIA_UNAVAILABLE');
      }
    }

    throw new AppError(
      'Unable to reach the media provider right now. Please try again shortly.',
      502,
      'PROVIDER_UNAVAILABLE'
    );
  }

  private mapMediaNode(node: any): MediaItem {
    const isVideo = Boolean(node.is_video || node.video_url || node.media_type === 2);
    const videoUrl = node.video_url || node.video_versions?.[0]?.url;
    const imageUrl =
      node.display_url ||
      node.image_versions2?.candidates?.[0]?.url ||
      node.thumbnail_url;

    const url = isVideo ? videoUrl : imageUrl;
    if (!url) {
      throw new AppError('Media URL was not returned by the provider.', 502, 'MEDIA_UNAVAILABLE');
    }

    const width = node.dimensions?.width || node.original_width || node.video_versions?.[0]?.width;
    const height = node.dimensions?.height || node.original_height || node.video_versions?.[0]?.height;
    const quality = width && height ? `${width}x${height}` : isVideo ? 'HD' : 'Original';

    return {
      id: uuidv4(),
      type: isVideo ? 'video' : 'image',
      url,
      thumbnail: node.thumbnail_url || node.display_url || node.image_versions2?.candidates?.[0]?.url,
      format: isVideo ? 'mp4' : 'jpg',
      quality,
      width,
      height,
      duration: node.video_duration,
    };
  }

  async fetchReel(url: string, shortcode?: string): Promise<InstagramFetchResponse> {
    return this.fetchPostOrReel(url, shortcode, 'reel');
  }

  async fetchPost(url: string, shortcode?: string): Promise<InstagramFetchResponse> {
    return this.fetchPostOrReel(url, shortcode, 'post');
  }

  async fetchCarousel(url: string, shortcode?: string): Promise<InstagramFetchResponse> {
    return this.fetchPostOrReel(url, shortcode, 'carousel');
  }

  private async fetchFromCoder2077(
    url: string,
    contentType: 'reel' | 'post' | 'carousel' | 'story' | 'profile' | 'youtube',
    username?: string
  ): Promise<InstagramFetchResponse> {
    if (contentType === 'youtube') {
      const ytRes = await axios.post(
        'https://social-download-all-in-one.p.rapidapi.com/v1/social/autolink',
        { url },
        {
          timeout: env.requestTimeoutMs,
          headers: {
            'X-RapidAPI-Key': env.mediaProviderApiKey,
            'X-RapidAPI-Host': 'social-download-all-in-one.p.rapidapi.com',
            'Content-Type': 'application/json',
          },
        }
      );
      const payload = ytRes.data;
      if (payload?.error || !Array.isArray(payload?.medias) || payload.medias.length === 0) {
        throw new AppError('Could not retrieve YouTube video.', 404, 'DELETED_CONTENT');
      }
      const videos = payload.medias.filter(
        (m: any) => m.type === 'video' && (m.extension === 'mp4' || !m.extension)
      );
      const audios = payload.medias.filter((m: any) => m.type === 'audio');
      const selectedStreams = [...videos.slice(0, 3), ...audios.slice(0, 1)];
      const streams = selectedStreams.length > 0 ? selectedStreams : [payload.medias[0]];

      return {
        success: true,
        contentType: 'youtube',
        username: payload.author || 'youtube',
        caption: payload.title,
        media: streams.map((s: any) => ({
          id: uuidv4(),
          type: 'video',
          url: s.url,
          thumbnail: payload.thumbnail,
          format: s.extension || (s.type === 'audio' ? 'm4a' : 'mp4'),
          quality: s.quality || (s.type === 'audio' ? 'Audio' : 'HD'),
          duration: payload.duration,
        })),
        provider: 'social-download-all-in-one',
      };
    }

    let response;
    try {
      response = await this.client.get('/fetch', {
        params: { url },
        timeout: contentType === 'story' ? 10000 : env.requestTimeoutMs,
      });
    } catch (err) {
      if (contentType === 'story') {
        throw new AppError(
          'This story has expired and is no longer available for download.',
          404,
          'EXPIRED_STORY'
        );
      }
      throw err;
    }
    const payload = response.data;
    if (!payload?.ok) {
      const rawMsg = String(payload?.error || payload?.detail || payload?.message || '');
      if (/private/i.test(rawMsg)) {
        throw new AppError(
          'This account is private. INSTAFLUX only supports publicly accessible media.',
          403,
          'PRIVATE_ACCOUNT'
        );
      }
      if (contentType === 'story' || /expired|24\s*h/i.test(rawMsg)) {
        throw new AppError(
          'This story has expired and is no longer available for download.',
          404,
          'EXPIRED_STORY'
        );
      }
      throw new AppError(
        rawMsg || 'This content could not be found. It may have been deleted or the link is incorrect.',
        404,
        'DELETED_CONTENT'
      );
    }

    const itemsRaw = Array.isArray(payload.items)
      ? payload.items
      : Array.isArray(payload.medias)
      ? payload.medias
      : [payload];

    const media: MediaItem[] = itemsRaw
      .filter((m: any) => m.download_url || m.url)
      .map((m: any) => {
        const isVideo = m.type === 'video' || Boolean(m.video_url);
        return {
          id: uuidv4(),
          type: isVideo ? 'video' : 'image',
          url: m.download_url || m.url,
          thumbnail:
            m.thumbnail_url ||
            m.thumbnail ||
            m.cover_url ||
            m.image_url ||
            m.preview_url ||
            m.poster ||
            payload.thumbnail_url ||
            payload.thumbnail,
          format: isVideo ? 'mp4' : 'jpg',
          quality: m.width && m.height ? `${m.width}x${m.height}` : isVideo ? 'HD' : 'Original',
          width: m.width,
          height: m.height,
          duration: m.duration ?? undefined,
        };
      });

    if (media.length === 0) {
      throw new AppError('Media URL was not returned by the provider.', 502, 'MEDIA_UNAVAILABLE');
    }

    const resolvedType = media.length > 1 && contentType === 'post' ? 'carousel' : contentType;
    return {
      success: true,
      contentType: resolvedType,
      username: payload.username || username,
      caption: payload.caption,
      media,
      profile:
        contentType === 'profile'
          ? {
              username: payload.username || username || 'instagram',
              profilePicUrl: media[0].url,
            }
          : undefined,
      provider: this.capabilities.name,
    };
  }

  private async fetchPostOrReel(
    url: string,
    shortcode: string | undefined,
    requestedType: 'reel' | 'post' | 'carousel'
  ): Promise<InstagramFetchResponse> {
    this.ensureConfigured();
    try {
      if (env.mediaProviderBaseUrl.includes('instagram-downloader-download-instagram-videos-stories1')) {
        const isYoutube = /youtube\.com|youtu\.be/i.test(url);
        return await this.fetchFromCoder2077(url, isYoutube ? 'youtube' : requestedType);
      }

      if (env.mediaProviderBaseUrl.includes('social-download-all-in-one')) {
        const response = await this.client.post('/v1/social/autolink', { url });
        const payload = response.data;
        if (payload?.error || !Array.isArray(payload?.medias) || payload.medias.length === 0) {
          throw new AppError(
            payload?.data?.message || payload?.message || 'Media not found or unavailable.',
            404,
            'DELETED_CONTENT'
          );
        }

        const media: MediaItem[] = payload.medias.map((m: any) => ({
          id: uuidv4(),
          type: m.type === 'video' ? 'video' : 'image',
          url: m.url,
          thumbnail: payload.thumbnail || m.thumbnail,
          format: m.extension || (m.type === 'video' ? 'mp4' : 'jpg'),
          quality: m.quality || (m.type === 'video' ? 'HD' : 'Original'),
          duration: payload.duration,
        }));

        const contentType = media.length > 1 ? 'carousel' : requestedType;
        return {
          success: true,
          contentType,
          username: payload.unique_id || payload.author,
          caption: payload.title,
          media,
          provider: this.capabilities.name,
        };
      }

      const response = await this.client.get('/get_media_data_v2.php', {
        params: { media_code: shortcode || url },
      });

      const data = response.data?.data || response.data;
      if (!data) {
        throw new AppError('Content not found or unavailable.', 404, 'DELETED_CONTENT');
      }
      if (data.error) {
        throw new AppError(String(data.error), 404, 'DELETED_CONTENT');
      }

      if (data.user?.is_private) {
        throw new AppError(
          'This account is private. INSTAFLUX only supports publicly accessible media.',
          403,
          'PRIVATE_ACCOUNT'
        );
      }

      const carouselItems = data.carousel_media || data.edge_sidecar_to_children?.edges?.map((e: any) => e.node);
      let media: MediaItem[] = [];
      let contentType: 'reel' | 'post' | 'carousel' = requestedType;

      if (Array.isArray(carouselItems) && carouselItems.length > 0) {
        contentType = 'carousel';
        media = carouselItems.map((item: any) => this.mapMediaNode(item));
      } else {
        if (data.is_video || data.product_type === 'clips') {
          contentType = requestedType === 'reel' || data.product_type === 'clips' ? 'reel' : 'post';
        } else {
          contentType = 'post';
        }
        media = [this.mapMediaNode(data)];
      }

      return {
        success: true,
        contentType,
        username: data.user?.username || data.owner?.username,
        caption: data.caption?.text || data.edge_media_to_caption?.edges?.[0]?.node?.text,
        media,
        provider: this.capabilities.name,
      };
    } catch (error) {
      this.handleProviderError(error);
    }
  }

  async fetchStory(url: string, username?: string, storyId?: string): Promise<InstagramFetchResponse> {
    this.ensureConfigured();
    if (!username) {
      throw new AppError('Username is required to fetch Stories.', 400, 'INVALID_URL');
    }

    try {
      if (env.mediaProviderBaseUrl.includes('instagram-downloader-download-instagram-videos-stories1')) {
        return await this.fetchFromCoder2077(url, 'story', username);
      }

      if (env.mediaProviderBaseUrl.includes('social-download-all-in-one')) {
        const response = await this.client.post('/v1/social/autolink', { url });
        const payload = response.data;
        if (payload?.error || !Array.isArray(payload?.medias) || payload.medias.length === 0) {
          throw new AppError(
            payload?.data?.message ||
              'No active Stories found. Stories expire after 24 hours or the account may be private.',
            404,
            'EXPIRED_STORY'
          );
        }

        const media: MediaItem[] = payload.medias.map((m: any) => ({
          id: uuidv4(),
          type: m.type === 'video' ? 'video' : 'image',
          url: m.url,
          thumbnail: payload.thumbnail || m.thumbnail,
          format: m.extension || (m.type === 'video' ? 'mp4' : 'jpg'),
          quality: m.quality || (m.type === 'video' ? 'HD' : 'Original'),
          duration: payload.duration,
        }));

        return {
          success: true,
          contentType: 'story',
          username: payload.unique_id || payload.author || username,
          media,
          provider: this.capabilities.name,
        };
      }

      const response = await this.client.get('/v1/stories', {
        params: { username_or_id_or_url: username },
      });

      const items = response.data?.data?.items || response.data?.items || [];
      if (!Array.isArray(items) || items.length === 0) {
        throw new AppError(
          'No active Stories found. Stories expire after 24 hours or the account may be private.',
          404,
          'EXPIRED_STORY'
        );
      }

      const filtered = storyId
        ? items.filter((item: any) => String(item.id).startsWith(storyId) || String(item.pk) === storyId)
        : items;

      const targetItems = filtered.length > 0 ? filtered : items;
      const media = targetItems.map((item: any) => this.mapMediaNode(item));

      return {
        success: true,
        contentType: 'story',
        username,
        media,
        provider: this.capabilities.name,
      };
    } catch (error) {
      this.handleProviderError(error);
    }
  }

  async fetchProfile(url: string, username?: string): Promise<InstagramFetchResponse> {
    this.ensureConfigured();
    if (!username) {
      throw new AppError('Username is required to fetch profile information.', 400, 'INVALID_URL');
    }

    try {
      if (env.mediaProviderBaseUrl.includes('instagram-downloader-download-instagram-videos-stories1')) {
        return await this.fetchFromCoder2077(url, 'profile', username);
      }

      if (env.mediaProviderBaseUrl.includes('social-download-all-in-one')) {
        const response = await this.client.post('/v1/social/autolink', { url });
        const payload = response.data;
        if (payload?.error || !Array.isArray(payload?.medias) || payload.medias.length === 0) {
          throw new AppError(
            payload?.data?.message || 'Profile picture or public profile info is unavailable.',
            404,
            'DELETED_CONTENT'
          );
        }

        const picUrl = payload.medias[0].url;
        return {
          success: true,
          contentType: 'profile',
          username: payload.unique_id || payload.author || username,
          media: [
            {
              id: uuidv4(),
              type: 'image',
              url: picUrl,
              thumbnail: payload.thumbnail || picUrl,
              format: 'jpg',
              quality: 'HD',
            },
          ],
          profile: {
            username: payload.unique_id || payload.author || username,
            fullName: payload.title || username,
            profilePicUrl: picUrl,
          },
          provider: this.capabilities.name,
        };
      }

      const response = await this.client.get('/v1/info', {
        params: { username_or_id_or_url: username },
      });

      const data = response.data?.data || response.data;
      if (!data || !data.username) {
        throw new AppError('Profile not found.', 404, 'DELETED_CONTENT');
      }

      const picUrl = data.hd_profile_pic_url_info?.url || data.profile_pic_url_hd || data.profile_pic_url;
      const media: MediaItem[] = picUrl
        ? [
            {
              id: uuidv4(),
              type: 'image',
              url: picUrl,
              thumbnail: data.profile_pic_url,
              format: 'jpg',
              quality: 'HD',
            },
          ]
        : [];

      return {
        success: true,
        contentType: 'profile',
        username: data.username,
        media,
        profile: {
          username: data.username,
          fullName: data.full_name,
          biography: data.biography,
          profilePicUrl: picUrl,
          isPrivate: Boolean(data.is_private),
          isVerified: Boolean(data.is_verified),
          followersCount: data.follower_count,
          followingCount: data.following_count,
          postsCount: data.media_count,
        },
        provider: this.capabilities.name,
      };
    } catch (error) {
      this.handleProviderError(error);
    }
  }

  async fetchProfilePicture(url: string, username?: string): Promise<InstagramFetchResponse> {
    return this.fetchProfile(url, username);
  }
}
