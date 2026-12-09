import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { setMediaProvider } from '../src/providers/providerFactory';
import { AppError, InstagramMediaProvider } from '../src/types/instagram';
import { clearDownloadRegistry } from '../src/services/downloadService';

const app = createApp();

const mockProvider: InstagramMediaProvider = {
  capabilities: {
    name: 'mock-provider',
    supportsReel: true,
    supportsPost: true,
    supportsCarousel: true,
    supportsStory: true,
    supportsProfile: true,
    supportsProfilePicture: true,
  },
  async fetchReel() {
    return {
      success: true,
      contentType: 'reel',
      username: 'creator',
      media: [
        {
          id: 'reel-1',
          type: 'video',
          url: 'https://scontent.cdninstagram.com/reel.mp4',
          thumbnail: 'https://scontent.cdninstagram.com/reel.jpg',
          format: 'mp4',
          quality: '1080x1920',
          duration: 15,
        },
      ],
    };
  },
  async fetchPost(_url, shortcode) {
    if (shortcode === 'CAROUSEL1') {
      return {
        success: true,
        contentType: 'carousel',
        username: 'photographer',
        media: [
          {
            id: 'c-1',
            type: 'image',
            url: 'https://scontent.cdninstagram.com/1.jpg',
            format: 'jpg',
            quality: '1080x1080',
          },
          {
            id: 'c-2',
            type: 'video',
            url: 'https://scontent.cdninstagram.com/2.mp4',
            format: 'mp4',
            quality: '1080x1080',
          },
        ],
      };
    }
    if (shortcode === 'PRIVATE1') {
      throw new AppError('This account is private.', 403, 'PRIVATE_ACCOUNT');
    }
    return {
      success: true,
      contentType: 'post',
      username: 'photographer',
      media: [
        {
          id: 'post-1',
          type: 'image',
          url: 'https://scontent.cdninstagram.com/post.jpg',
          format: 'jpg',
          quality: '1080x1350',
        },
      ],
    };
  },
  async fetchCarousel() {
    return this.fetchPost('', 'CAROUSEL1');
  },
  async fetchStory(_url, username) {
    if (username === 'expireduser') {
      throw new AppError('No active Stories found.', 404, 'EXPIRED_STORY');
    }
    return {
      success: true,
      contentType: 'story',
      username,
      media: [
        {
          id: 'story-1',
          type: 'image',
          url: 'https://scontent.cdninstagram.com/story.jpg',
          format: 'jpg',
          quality: '1080x1920',
        },
      ],
    };
  },
  async fetchProfile(_url, username) {
    return {
      success: true,
      contentType: 'profile',
      username,
      media: [
        {
          id: 'pfp-1',
          type: 'image',
          url: 'https://scontent.cdninstagram.com/pfp.jpg',
          format: 'jpg',
          quality: 'HD',
        },
      ],
      profile: {
        username: username || 'user',
        fullName: 'Test User',
        profilePicUrl: 'https://scontent.cdninstagram.com/pfp.jpg',
        followersCount: 1200,
      },
    };
  },
  async fetchProfilePicture(url, username) {
    return this.fetchProfile(url, username);
  },
};

describe('INSTAFLUX API', () => {
  beforeEach(() => {
    setMediaProvider(mockProvider);
    clearDownloadRegistry();
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('POST /api/instagram/fetch handles Reel URL', async () => {
    const res = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://www.instagram.com/reel/ABC123/' });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.contentType).toBe('reel');
    expect(res.body.media[0].downloadToken).toBeDefined();
  });

  it('POST /api/instagram/fetch handles Carousel URL and generates ZIP token', async () => {
    const res = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://www.instagram.com/p/CAROUSEL1/' });
    expect(res.status).toBe(200);
    expect(res.body.contentType).toBe('carousel');
    expect(res.body.media).toHaveLength(2);
    expect(res.body.zipDownloadToken).toBeDefined();
  });

  it('POST /api/instagram/fetch handles Story URL and expired Story', async () => {
    const okRes = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://www.instagram.com/stories/natgeo/123/' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.contentType).toBe('story');

    const expRes = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://www.instagram.com/stories/expireduser/123/' });
    expect(expRes.status).toBe(404);
    expect(expRes.body.code).toBe('EXPIRED_STORY');
  });

  it('POST /api/instagram/fetch handles Profile URL', async () => {
    const res = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://www.instagram.com/instagram/' });
    expect(res.status).toBe(200);
    expect(res.body.contentType).toBe('profile');
    expect(res.body.profile.username).toBe('instagram');
  });

  it('POST /api/instagram/fetch rejects invalid URL and private account', async () => {
    const invalidRes = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://google.com' });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.code).toBe('UNSUPPORTED_URL');

    const privateRes = await request(app)
      .post('/api/instagram/fetch')
      .send({ url: 'https://www.instagram.com/p/PRIVATE1/' });
    expect(privateRes.status).toBe(403);
    expect(privateRes.body.code).toBe('PRIVATE_ACCOUNT');
  });

  it('GET /api/download/:id returns 404 for unknown token', async () => {
    const res = await request(app).get('/api/download/nonexistent-token');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('MEDIA_UNAVAILABLE');
  });
});
