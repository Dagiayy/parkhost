import { env } from '../../config/env';
import { StorageProvider } from './types';
import { LocalStorageProvider } from './localStorageProvider';
import { S3StorageProvider } from './s3StorageProvider';

let instance: StorageProvider | undefined;

/** Selects the backend once at first use, per STORAGE_PROVIDER - never branch on the env var outside this file. */
export function getStorageProvider(): StorageProvider {
  if (instance) return instance;

  switch (env.STORAGE_PROVIDER) {
    case 'local':
      instance = new LocalStorageProvider();
      break;
    case 'cloud':
    case 's3':
      // env.ts already refuses to boot without credentials when STORAGE_PROVIDER is
      // cloud/s3; env.storageBucket always resolves (explicit STORAGE_BUCKET, or
      // `parkspot-uploads-${APP_ENV}` when unset - see config/env.ts).
      instance = new S3StorageProvider({
        bucket: env.storageBucket,
        region: env.STORAGE_REGION,
        endpoint: env.STORAGE_ENDPOINT,
        forcePathStyle: env.STORAGE_FORCE_PATH_STYLE,
        accessKeyId: env.STORAGE_ACCESS_KEY_ID!,
        secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY!,
      });
      break;
  }

  if (!instance) {
    throw new Error(`Unknown STORAGE_PROVIDER: ${env.STORAGE_PROVIDER}`);
  }

  return instance;
}

export * from './types';
export * from './prefixes';
