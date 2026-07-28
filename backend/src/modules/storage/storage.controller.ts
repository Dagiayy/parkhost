import { Request, Response } from 'express';
import { env } from '../../config/env';
import { getStorageProvider } from '../../lib/storage';
import { verifyLocalObjectUrl } from '../../lib/storage/localSignedUrl';

/** Serves objects for the local dev/test StorageProvider - only reachable when STORAGE_PROVIDER=local. */
export async function serveLocalObjectHandler(req: Request, res: Response) {
  if (env.STORAGE_PROVIDER !== 'local') {
    return res.status(404).json({ error: 'NotFound' });
  }

  const key = decodeURIComponent(req.params[0] ?? '');
  const { exp, sig } = req.query as { exp?: string; sig?: string };
  if (!verifyLocalObjectUrl(key, exp, sig)) {
    return res.status(403).json({ error: 'Forbidden', message: 'Invalid or expired signed URL' });
  }

  const object = await getStorageProvider().getObject(key);
  if (!object) {
    return res.status(404).json({ error: 'NotFound' });
  }

  res.setHeader('Content-Type', object.contentType);
  res.setHeader('Cache-Control', 'private, max-age=0, no-store');
  res.send(object.body);
}
