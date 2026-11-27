/**
 * media-mcp fork routes, mounted at /api/v1/media-mcp (see FORK.md).
 *
 * Everything acts for the signed-in user. Requests themselves always go
 * through Seerr's normal request flow (permissions, quotas, approval); these
 * routes never ask media-mcp to request anything.
 */
import {
  getUserFilters,
  isMediaMcpConfigured,
  mediaMcpApi,
  setUserFilters,
} from '@server/lib/mediaMcp';
import logger from '@server/logger';
import type { Response } from 'express';
import { Router } from 'express';

const mediaMcpRoutes = Router();

/** Decisions a user may make from the UI. "approve" is deliberately absent. */
const DECISIONS = ['requested', 'pass', 'reject', 'restore', 'watched'];

mediaMcpRoutes.get('/filters', async (req, res) => {
  return res.status(200).json(await getUserFilters(req.user!.id));
});

mediaMcpRoutes.post('/filters', async (req, res) => {
  return res.status(200).json(await setUserFilters(req.user!.id, req.body));
});

mediaMcpRoutes.get('/status', async (req, res) => {
  return res.status(200).json({
    enabled: isMediaMcpConfigured() && Boolean(req.user?.plexId),
  });
});

mediaMcpRoutes.use('/foryou', (req, res, next) => {
  if (!isMediaMcpConfigured()) {
    return res
      .status(404)
      .json({ message: 'Recommendations are not set up on this server.' });
  }
  if (!req.user?.plexId) {
    return res.status(400).json({
      message: 'Recommendations need a Plex account linked to your user.',
    });
  }
  next();
});

const forward = async (
  method: 'get' | 'post',
  path: string,
  res: Response,
  body?: unknown
) => {
  try {
    const response = await mediaMcpApi().request({
      method,
      url: path,
      data: body,
    });
    return res.status(response.status).json(response.data);
  } catch (e) {
    logger.error('media-mcp request failed', {
      label: 'media-mcp',
      errorMessage: e.message,
    });
    return res
      .status(502)
      .json({ message: 'The recommendation service is not reachable.' });
  }
};

mediaMcpRoutes.get('/foryou/feed', (req, res) => {
  const view = ['feed', 'passed', 'rejected', 'watched'].includes(
    String(req.query.view)
  )
    ? String(req.query.view)
    : 'feed';
  return forward('get', `/users/${req.user!.plexId}/feed?view=${view}`, res);
});

mediaMcpRoutes.get('/foryou/titles', (req, res) => {
  const ids = String(req.query.ids ?? '')
    .split(',')
    .filter((id) => /^[mt]\d{1,10}$/.test(id))
    .slice(0, 100)
    .join(',');
  return forward('get', `/users/${req.user!.plexId}/titles?ids=${ids}`, res);
});

mediaMcpRoutes.post<{ id: string; decision: string }>(
  '/foryou/items/:id/:decision',
  (req, res) => {
    if (
      !/^[mt]\d{1,10}$/.test(req.params.id) ||
      !DECISIONS.includes(req.params.decision)
    ) {
      return res.status(400).json({ message: 'Unknown action.' });
    }
    return forward(
      'post',
      `/users/${req.user!.plexId}/items/${req.params.id}/${req.params.decision}`,
      res,
      {}
    );
  }
);

mediaMcpRoutes.post('/foryou/generate', (req, res) => {
  return forward('post', `/users/${req.user!.plexId}/generate`, res, {
    count: 5,
  });
});

export default mediaMcpRoutes;
