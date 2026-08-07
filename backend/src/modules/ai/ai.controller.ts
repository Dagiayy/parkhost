import { Request, Response } from 'express';
import { logger } from '../../lib/logger';
import { aiService } from './ai.service';
import { runDriverAgentTurn, DriverChatMessage } from './driverAgent.service';

export class AiController {
  public async handlePrompt(req: Request, res: Response): Promise<void> {
    try {
      const { prompt, role } = req.body;

      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'ValidationError', message: 'Prompt string is required' });
        return;
      }

      // Client-supplied `role` only ever picks which persona's UI copy/quick-prompts to
      // match - it must never be trusted to unlock real financial data. Whether the caller
      // actually GETS a real manager report or admin query is decided inside ai.service.ts
      // purely from req.user (set by optionalAuth) and that user's CAN_VIEW_FINANCIAL_REPORTS
      // permission, never from this field.
      const userRole = (role || req.user?.role || 'driver') as 'driver' | 'provider' | 'admin';
      const actor = req.user ? { id: req.user.id, role: req.user.role, companyId: req.user.companyId ?? null } : null;
      const response = await aiService.processPrompt(prompt, userRole, actor);

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (error: any) {
      logger.error({ err: error }, 'AI prompt processing failed');
      res.status(500).json({
        error: 'InternalServerError',
        message: error.message || 'Failed to process AI prompt',
      });
    }
  }

  public async handleDriverChat(req: Request, res: Response): Promise<void> {
    try {
      const { messages } = req.body as { messages?: DriverChatMessage[] };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'ValidationError', message: 'messages array is required' });
        return;
      }
      const valid = messages.every(
        (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim().length > 0,
      );
      if (!valid) {
        res.status(400).json({ error: 'ValidationError', message: 'Each message needs role ("user"|"assistant") and non-empty content' });
        return;
      }

      const response = await runDriverAgentTurn(req.user!.id, messages, req);

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (error: any) {
      // runDriverAgentTurn itself degrades Gemini failures to a friendly in-conversation
      // reply, so landing here means something genuinely unexpected happened - log the
      // real cause (this codepath previously masked it behind a generic client message,
      // because the response used `error` for the human text instead of `message`, the
      // field both apps/web's apiFetch and apps/mobile's ApiClient actually read).
      logger.error({ err: error }, 'Driver chat processing failed');
      res.status(500).json({
        error: 'InternalServerError',
        message: error.message || 'Failed to process driver chat message',
      });
    }
  }
}

export const aiController = new AiController();
