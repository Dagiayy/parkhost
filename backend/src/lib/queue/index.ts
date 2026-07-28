import { Job, JobsOptions, Queue } from 'bullmq';
import { env } from '../../config/env';
import { queueConnection } from './connection';
import { QUEUE_DEFINITIONS, QueueName } from './definitions';

const queues = new Map<QueueName, Queue>();

/** One cached Queue instance per name, configured with that queue's own retry/backoff defaults. */
export function getQueue(name: QueueName): Queue {
  let queue = queues.get(name);
  if (!queue) {
    queue = new Queue(name, {
      connection: queueConnection,
      prefix: env.QUEUE_PREFIX,
      defaultJobOptions: QUEUE_DEFINITIONS[name].defaultJobOptions,
    });
    queues.set(name, queue);
  }
  return queue;
}

/** Producer-side helper - the only thing call sites elsewhere in the app should use to schedule work. */
export function enqueue<T = unknown>(
  queueName: QueueName,
  jobName: string,
  data: T,
  opts?: JobsOptions,
): Promise<Job<T>> {
  return getQueue(queueName).add(jobName, data, opts);
}

export * from './definitions';
export { queueConnection } from './connection';
