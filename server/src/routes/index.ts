import { Router } from 'express';
import conversationsRouter from '@/routes/conversations';
import healthRouter from '@/routes/health';

const router = Router();

router.use('/conversations', conversationsRouter);
router.use('/health', healthRouter);

export default router;
