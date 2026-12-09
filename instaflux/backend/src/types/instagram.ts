export type InstagramContentType =
  | 'reel'
  | 'post'
  | 'carousel'
  | 'story'
  | 'profile'
  | 'youtube';

export type MediaItemType = 'video' | 'image';

export interface MediaItem {
  id: string;
  type: MediaItemType;
  url: string;
  downloadToken?: string;
  thumbnail?: string;
  thumbnailToken?: string;
  format: string;
  quality?: string;
  width?: number;
  height?: number;
  duration?: number;
  fileSize?: number;
}

export interface ProfileInfo {
  username: string;
  fullName?: string;
  biography?: string;
  profilePicUrl: string;
  isPrivate?: boolean;
  isVerified?: boolean;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
}

export interface InstagramFetchResponse {
  success: boolean;
  contentType: InstagramContentType;
  username?: string;
  caption?: string;
  media: MediaItem[];
  profile?: ProfileInfo;
  zipDownloadToken?: string;
  provider?: string;
}

export type InstagramErrorCode =
  | 'INVALID_URL'
  | 'UNSUPPORTED_URL'
  | 'PRIVATE_ACCOUNT'
  | 'EXPIRED_STORY'
  | 'DELETED_CONTENT'
  | 'UNSUPPORTED_CONTENT_TYPE'
  | 'PROVIDER_UNAVAILABLE'
  | 'API_QUOTA_EXCEEDED'
  | 'INVALID_CREDENTIALS'
  | 'MISSING_API_KEY'
  | 'NETWORK_TIMEOUT'
  | 'DOWNLOAD_INTERRUPTED'
  | 'MEDIA_UNAVAILABLE'
  | 'STORAGE_FAILURE'
  | 'RATE_LIMIT_EXCEEDED';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: InstagramErrorCode;

  constructor(message: string, statusCode: number, code: InstagramErrorCode) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export interface ParsedInstagramUrl {
  originalUrl: string;
  normalizedUrl: string;
  contentType: InstagramContentType;
  shortcode?: string;
  username?: string;
  storyId?: string;
}

export interface ProviderCapabilities {
  name: string;
  supportsReel: boolean;
  supportsPost: boolean;
  supportsCarousel: boolean;
  supportsStory: boolean;
  supportsProfile: boolean;
  supportsProfilePicture: boolean;
}

export interface InstagramMediaProvider {
  readonly capabilities: ProviderCapabilities;
  fetchReel(url: string, shortcode?: string): Promise<InstagramFetchResponse>;
  fetchPost(url: string, shortcode?: string): Promise<InstagramFetchResponse>;
  fetchCarousel(url: string, shortcode?: string): Promise<InstagramFetchResponse>;
  fetchStory(url: string, username?: string, storyId?: string): Promise<InstagramFetchResponse>;
  fetchProfile(url: string, username?: string): Promise<InstagramFetchResponse>;
  fetchProfilePicture(url: string, username?: string): Promise<InstagramFetchResponse>;
}
