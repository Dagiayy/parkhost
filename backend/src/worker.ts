import './lib/errorTracking';
import { Job, Worker } from 'bullmq';
import { env } from './config/env';
import { logger } from './lib/logger';
import { captureException } from './lib/errorTracking';
import { runWithLogContext } from './lib/logContext';
import { queueConnection } from './lib/queue/connection';
import { QUEUE_DEFINITIONS, QueueName } from './lib/queue/definitions';
import { registerRepeatableJobs } from './lib/queue/scheduler';
import { jobProcessors } from './jobs';

// Separate process from server.ts on purpose: in production this scales independently
// of the API (more worker replicas under load, zero-downtime API deploys that don't
// interrupt in-flight jobs). Locally, `npm run worker` runs it alongside `npm run dev`.
const workers = (Object.keys(QUEUE_DEFINITIONS) as QueueName[]).map((name) => {
  const definition = QUEUE_DEFINITIONS[name];
  // job.id doubles as the correlation id (request_id in log output) for everything this
  // job does - same "one id ties logs together" idea as requestContext.ts on the HTTP
  // side. Individual processors (e.g. capacity-reconciliation) nest facility_id further.
  const processor = (job: Job) =>
    runWithLogContext({ requestId: job.id ?? 'unknown', queue: name, jobName: job.name }, () => jobProcessors[name](job));

  const worker = new Worker(name, processor, {
    connection: queueConnection,
    prefix: env.QUEUE_PREFIX,
    concurrency: definition.concurrency,
    limiter: definition.limiter,
  });

  worker.on('completed', (job) => {
    logger.info({ queue: name, jobId: job.id, jobName: job.name }, 'Job completed');
  });
  worker.on('failed', (job, err) => {
    logger.error({ queue: name, jobId: job?.id, jobName: job?.name, err }, 'Job failed');
    captureException(err, { tags: { queue: name }, extra: { jobId: job?.id, jobName: job?.name } });
  });

  return worker;
});

let shuttingDown = false;

async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Worker process shutting down');
  await Promise.all(workers.map((w) => w.close()));
  await queueConnection.quit();
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

registerRepeatableJobs()
  .then(() => {
    logger.info({ queues: Object.keys(QUEUE_DEFINITIONS) }, 'Worker process started');
  })
  .catch((err) => {
    logger.error({ err }, 'Worker failed to start');
    process.exit(1);
  });

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled promise rejection in worker process');
  captureException(reason);
});
process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception in worker process - exiting');
  captureException(err);
  process.exit(1);
});
