export type InstagramContentType =
  | 'reel'
  | 'post'
  | 'carousel'
  | 'story'
  | 'profile'
  | 'youtube';

export interface MediaItem {
  id: string;
  type: 'video' | 'image';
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

export interface DownloadHistoryItem {
  id: string;
  url: string;
  contentType: InstagramContentType;
  username?: string;
  thumbnail?: string;
  downloadedAt: string;
}
