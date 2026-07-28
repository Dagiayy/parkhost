export interface PutObjectInput {
  key: string;
  body: Buffer;
  contentType: string;
}

export interface StoredObject {
  body: Buffer;
  contentType: string;
}

export interface SignedUrlOptions {
  expiresInSeconds?: number;
}

/**
 * Implemented by all three backends (local/Postgres, cloud/MinIO, production S3) - see
 * backend/src/lib/storage/index.ts for the factory that picks one via STORAGE_PROVIDER.
 * Business logic depends on this interface only, never on a specific backend.
 */
export interface StorageProvider {
  putObject(input: PutObjectInput): Promise<void>;
  getObject(key: string): Promise<StoredObject | null>;
  deleteObject(key: string): Promise<void>;
  /** Time-limited, tamper-proof URL to read the object - never returns a permanent/public link. */
  getSignedUrl(key: string, options?: SignedUrlOptions): Promise<string>;
}
