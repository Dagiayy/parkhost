import { Router } from 'express';
import { aiController } from './ai.controller';

const router = Router();

// POST /api/v1/ai/query
router.post('/query', (req, res) => aiController.handlePrompt(req, res));

export default router;
