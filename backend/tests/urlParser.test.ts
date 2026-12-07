import { describe, it, expect } from 'vitest';
import { parseInstagramUrl, isAllowedMediaUrl } from '../src/utils/urlParser';
import { AppError } from '../src/types/instagram';

describe('parseInstagramUrl', () => {
  it('parses Reel URLs', () => {
    const res = parseInstagramUrl('https://www.instagram.com/reel/C12345abc/');
    expect(res.contentType).toBe('reel');
    expect(res.shortcode).toBe('C12345abc');
  });

  it('parses Post URLs', () => {
    const res = parseInstagramUrl('https://instagram.com/p/D98765xyz/');
    expect(res.contentType).toBe('post');
    expect(res.shortcode).toBe('D98765xyz');
  });

  it('parses Story URLs with and without storyId', () => {
    const res1 = parseInstagramUrl('https://www.instagram.com/stories/natgeo/33445566/');
    expect(res1.contentType).toBe('story');
    expect(res1.username).toBe('natgeo');
    expect(res1.storyId).toBe('33445566');

    const res2 = parseInstagramUrl('https://www.instagram.com/stories/natgeo/');
    expect(res2.contentType).toBe('story');
    expect(res2.username).toBe('natgeo');
    expect(res2.storyId).toBeUndefined();
  });

  it('parses Profile URLs', () => {
    const res = parseInstagramUrl('https://www.instagram.com/instagram/');
    expect(res.contentType).toBe('profile');
    expect(res.username).toBe('instagram');
  });

  it('rejects non-Instagram URLs', () => {
    expect(() => parseInstagramUrl('https://example.com/reel/123')).toThrow(AppError);
  });

  it('rejects empty or invalid URLs', () => {
    expect(() => parseInstagramUrl('')).toThrow(AppError);
    expect(() => parseInstagramUrl('not a url')).toThrow(AppError);
  });
});

describe('isAllowedMediaUrl (SSRF protection)', () => {
  it('allows official Instagram CDN domains', () => {
    expect(isAllowedMediaUrl('https://scontent.cdninstagram.com/v/t51.2885-15/123.jpg')).toBe(true);
    expect(isAllowedMediaUrl('https://instagram.fdel1-1.fna.fbcdn.net/v/video.mp4')).toBe(true);
  });

  it('blocks localhost and private IP ranges', () => {
    expect(isAllowedMediaUrl('http://localhost:4000/secret')).toBe(false);
    expect(isAllowedMediaUrl('http://127.0.0.1/admin')).toBe(false);
    expect(isAllowedMediaUrl('http://169.254.169.254/latest/meta-data/')).toBe(false);
    expect(isAllowedMediaUrl('http://192.168.1.1/router')).toBe(false);
    expect(isAllowedMediaUrl('http://10.0.0.1/internal')).toBe(false);
  });
});
