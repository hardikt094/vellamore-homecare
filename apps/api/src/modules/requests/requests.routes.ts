import { Router, type RequestHandler } from 'express';
import {
  createRequestSchema,
  listRequestsQuerySchema,
  updateStatusSchema,
} from '@vellamore/shared';
import { currentUser, requireRole } from '../../middleware/auth';
import { parseOrThrow } from '../../lib/validate';
import type { RequestsService } from './requests.service';

export function requestsRoutes(deps: { service: RequestsService; authenticate: RequestHandler }) {
  const router = Router();
  router.use(deps.authenticate);

  router.get('/', async (req, res) => {
    const { status } = parseOrThrow(listRequestsQuerySchema, req.query);
    res.json({ requests: await deps.service.list(currentUser(req), status) });
  });

  router.post('/', requireRole('HOMEOWNER'), async (req, res) => {
    const input = parseOrThrow(createRequestSchema, req.body);
    res.status(201).json({ request: await deps.service.create(currentUser(req), input) });
  });

  router.get('/:id', async (req, res) => {
    res.json({ request: await deps.service.get(currentUser(req), String(req.params.id)) });
  });

  router.patch('/:id/status', requireRole('STAFF'), async (req, res) => {
    const { status } = parseOrThrow(updateStatusSchema, req.body);
    const request = await deps.service.updateStatus(
      currentUser(req),
      String(req.params.id),
      status,
    );
    res.json({ request });
  });

  return router;
}
