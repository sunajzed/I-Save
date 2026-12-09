import { Router, Request, Response, NextFunction } from 'express';
import { openRouterPool } from '../services/openRouterService';
import { AppError } from '../types/instagram';

const router = Router();

type AiAction = 'rewrite' | 'hooks' | 'summary' | 'translate' | 'custom';

router.get('/health', (_req: Request, res: Response) => {
  res.json({
    success: true,
    ...openRouterPool.getHealthSummary(),
  });
});

router.post('/analyze', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { caption, username, contentType, action, customPrompt } = req.body as {
      caption?: string;
      username?: string;
      contentType?: string;
      action?: AiAction;
      customPrompt?: string;
    };

    const contextText = (caption || '').trim() || `A ${contentType || 'social'} post by @${username || 'creator'}`;
    const systemPrompt =
      'You are VYLO AI, a concise, engaging social media assistant. Keep responses crisp, practical, and well-formatted.';

    let userPrompt = '';
    switch (action) {
      case 'rewrite':
        userPrompt = `Rewrite this ${contentType || 'post'} caption into 2 engaging variations and suggest 5 relevant hashtags:\n\n"${contextText}"`;
        break;
      case 'hooks':
        userPrompt = `Based on this ${contentType || 'video'} context, write 3 scroll-stopping opening hooks for a short-form video:\n\n"${contextText}"`;
        break;
      case 'summary':
        userPrompt = `Summarize this content into 3 concise bullet points:\n\n"${contextText}"`;
        break;
      case 'translate':
        userPrompt = `Translate this caption/title into natural English (if already English, polish it cleanly):\n\n"${contextText}"`;
        break;
      case 'custom':
        if (!customPrompt || !customPrompt.trim()) {
          throw new AppError('Please enter a prompt for VYLO AI.', 400, 'INVALID_URL');
        }
        userPrompt = `Context (${contentType || 'post'} by @${username || 'creator'}): "${contextText}"\n\nUser request: ${customPrompt.trim()}`;
        break;
      default:
        throw new AppError('Invalid AI action.', 400, 'UNSUPPORTED_CONTENT_TYPE');
    }

    const result = await openRouterPool.chatCompletion(systemPrompt, userPrompt);
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
});

export default router;
