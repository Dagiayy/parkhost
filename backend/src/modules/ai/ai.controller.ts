import { Request, Response } from 'express';
import { aiService } from './ai.service';

export class AiController {
  public async handlePrompt(req: Request, res: Response): Promise<void> {
    try {
      const { prompt, role } = req.body;

      if (!prompt || typeof prompt !== 'string') {
        res.status(400).json({ error: 'Prompt string is required' });
        return;
      }

      const userRole = (role || (req as any).user?.role || 'driver') as 'driver' | 'provider' | 'admin';
      const response = await aiService.processPrompt(prompt, userRole);

      res.status(200).json({
        success: true,
        data: response,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message || 'Failed to process AI prompt',
      });
    }
  }
}

export const aiController = new AiController();
