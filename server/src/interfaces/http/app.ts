import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { z } from 'zod';
import type { SubmitProjectRequest } from '../../application/submitProjectRequest.js';
import type { Logger } from '../../domain/projectRequest.js';

const line = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .regex(/^[^\r\n]*$/);

const bodySchema = z.object({
  name: line(120).min(2),
  email: z.string().trim().max(160).pipe(z.email()),
  company: line(120).optional(),
  project_type: z.array(line(80).min(1)).min(1).max(20),
  description: z.string().trim().max(3000).optional(),
  budget_range: line(40).optional(),
});

interface Options {
  submit: SubmitProjectRequest;
  allowedOrigins: string[];
  logger: Logger;
  trustProxy?: number;
}

export function createApp({ submit, allowedOrigins, logger, trustProxy = 0 }: Options) {
  const app = express();
  app.set('trust proxy', trustProxy);
  app.use(helmet());
  app.use(cors({ origin: allowedOrigins, methods: ['GET', 'POST'] }));
  app.use(express.json({ limit: '20kb' }));

  app.get('/health', (_req, res) => void res.json({ status: 'ok' }));

  const limiter = rateLimit({ windowMs: 15 * 60_000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false });

  app.post('/api/projects/submit', limiter, async (req, res) => {
    const parsed = bodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, message: 'Datos no válidos', data: parsed.error.issues });
      return;
    }
    const { project_type, budget_range, ...rest } = parsed.data;
    const result = await submit({ ...rest, projectTypes: project_type, budgetRange: budget_range });
    res.status(201).json({ ok: true, message: 'Solicitud recibida', data: result });
  });

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = typeof error?.status === 'number' && error.status < 500 ? error.status : 500;
    if (status === 500) logger.error('Error no controlado', error);
    res.status(status).json({ ok: false, message: status === 500 ? 'Error interno' : 'Petición no válida' });
  };
  app.use(handleError);

  return app;
}
