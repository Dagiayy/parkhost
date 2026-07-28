import { NextFunction, Request, RequestHandler, Response } from 'express';
import { createHash } from 'crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { logger } from '../lib/logger';

const IDEMPOTENCY_HEADER = 'idempotency-key';
const TTL_HOURS = 24;

// Requests before a user exists (signup) share this bucket, scoped further by their own
// client-generated key - a UUID collision between two different anonymous callers is
// astronomically unlikely, and there's no other identity to scope by yet.
const ANONYMOUS_USER_ID = 'anonymous';

interface StoredResponseHeaders {
  'set-cookie'?: string[];
}

function computeRequestHash(req: Request): string {
  const parts: unknown[] = [req.body ?? {}];
  if (req.file) {
    // Metadata only, not file bytes - cheap, and enough to catch "same key, different
    // upload" reuse bugs without hashing potentially large file buffers on every request.
    parts.push({ originalname: req.file.originalname, size: req.file.size, mimetype: req.file.mimetype });
  }
  return createHash('sha256').update(JSON.stringify(parts)).digest('hex');
}

async function clearRecord(key: string, endpoint: string, userId: string): Promise<void> {
  await prisma.idempotencyKey.deleteMany({ where: { key, endpoint, userId } });
}

/** Reads whatever Set-Cookie header(s) the handler has queued so far - always called before the response is sent. */
function captureSetCookie(res: Response): string[] | undefined {
  const raw = res.getHeader('set-cookie');
  if (raw === undefined) return undefined;
  return Array.isArray(raw) ? raw.map(String) : [String(raw)];
}

function extractStoredSetCookie(responseHeaders: Prisma.JsonValue | null): string[] | undefined {
  if (!responseHeaders || typeof responseHeaders !== 'object' || Array.isArray(responseHeaders)) return undefined;
  const setCookie = (responseHeaders as StoredResponseHeaders)['set-cookie'];
  return Array.isArray(setCookie) && setCookie.every((c) => typeof c === 'string') ? setCookie : undefined;
}

/**
 * Optional `Idempotency-Key` support (see CLAUDE.md "Idempotency convention" and
 * planidempotency.md) for mutating endpoints that could plausibly be retried - network
 * drop, offline-queue replay, a client that doesn't know if its last request landed.
 * Stores (key, endpoint, response, created_at) and replays the stored response - status,
 * body, and any Set-Cookie headers - on a duplicate key instead of re-executing the
 * handler. Only Set-Cookie is replayed, not headers generally: most others
 * (Content-Length, rate-limit counters, Date) shouldn't be replayed verbatim, but a
 * replayed signup/login must still hand the browser its refresh-token cookie.
 *
 * Additive, not required: a request without the header just proceeds normally.
 *
 * Only responses under 500 are cached. A 5xx means the operation didn't actually
 * complete, so a retry with the same key must be allowed to execute for real - the
 * pending record is cleared instead of persisted.
 */
export function idempotent(): RequestHandler {
  return async (req: Request, res: Response, next: NextFunction) => {
    const key = req.get(IDEMPOTENCY_HEADER);
    if (!key) return next();

    const endpoint = `${req.method} ${req.originalUrl}`;
    const userId = req.user?.id ?? ANONYMOUS_USER_ID;
    const requestHash = computeRequestHash(req);

    try {
      await prisma.idempotencyKey.create({
        data: { key, endpoint, userId, requestHash, expiresAt: new Date(Date.now() + TTL_HOURS * 60 * 60 * 1000) },
      });
    } catch (err) {
      if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
        throw err;
      }

      const existing = await prisma.idempotencyKey.findUnique({
        where: { key_endpoint_userId: { key, endpoint, userId } },
      });
      if (!existing) {
        // Deleted between our failed create and this read (finished-and-expired, or a
        // concurrent failure cleanup) - treat as if we'd won the race.
        return next();
      }
      if (existing.requestHash !== requestHash) {
        return res.status(422).json({
          error: 'IdempotencyKeyReuse',
          message: 'This Idempotency-Key was already used with a different request',
        });
      }
      if (existing.status === 'PENDING') {
        return res.status(409).json({
          error: 'RequestInProgress',
          message: 'A request with this Idempotency-Key is already being processed',
        });
      }

      const setCookie = extractStoredSetCookie(existing.responseHeaders);
      if (setCookie) res.setHeader('Set-Cookie', setCookie);

      if (existing.responseBody === null || existing.responseBody === undefined) {
        return res.status(existing.responseStatus ?? 200).end();
      }
      return res.status(existing.responseStatus ?? 200).json(existing.responseBody);
    }

    let capturedBody: unknown;
    let capturedSetCookie: string[] | undefined;
    const originalJson = res.json.bind(res);
    res.json = (body: unknown) => {
      capturedBody = body;
      capturedSetCookie = captureSetCookie(res);
      return originalJson(body);
    };

    let settled = false;
    res.on('finish', () => {
      if (settled) return;
      settled = true;
      void (async () => {
        try {
          if (res.statusCode >= 500) {
            await clearRecord(key, endpoint, userId);
            return;
          }
          const responseHeaders: Prisma.InputJsonValue | typeof Prisma.DbNull = capturedSetCookie
            ? { 'set-cookie': capturedSetCookie }
            : Prisma.DbNull;
          await prisma.idempotencyKey.update({
            where: { key_endpoint_userId: { key, endpoint, userId } },
            data: {
              status: 'COMPLETED',
              responseStatus: res.statusCode,
              responseBody: capturedBody === undefined ? Prisma.DbNull : (capturedBody as Prisma.InputJsonValue),
              responseHeaders,
            },
          });
        } catch (err) {
          logger.error({ err, key, endpoint }, 'Failed to finalize idempotency record');
        }
      })();
    });
    res.on('close', () => {
      if (settled || res.writableEnded) return;
      settled = true;
      // Connection dropped mid-request, not a real completion - clear the pending
      // record so a genuine retry can execute rather than being stuck behind it.
      void clearRecord(key, endpoint, userId).catch((err) =>
        logger.error({ err, key, endpoint }, 'Failed to clear abandoned idempotency record'),
      );
    });

    next();
  };
}
