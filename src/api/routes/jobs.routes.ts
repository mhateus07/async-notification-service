import { Router } from 'express';
import { getJobStatus } from '../controllers/jobs.controller';

const router = Router();

router.get('/status/:id', getJobStatus);

export default router;
