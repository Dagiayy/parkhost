import pino from 'pino';
import { env } from '../config/env';

// pino-pretty is a devDependency on purpose (real prod images shouldn't ship it) -
// so only use it when it's actually resolvable, not just because NODE_ENV says "development".
// A container built from the production Dockerfile stage never has it, even in a dev/demo compose stack.
function resolvePrettyTransport() {
  if (env.isProduction) return undefined;
  try {
    require.resolve('pino-pretty');
    return { target: 'pino-pretty', options: { colorize: true } };
  } catch {
    return undefined;
  }
}

export const logger = pino({
  level: env.isProduction ? 'info' : 'debug',
  redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.passwordHash'],
  transport: resolvePrettyTransport(),
});
