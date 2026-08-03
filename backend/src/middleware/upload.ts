import multer from 'multer';
import { AppError } from '../lib/errors';

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

/** Buffers the file in memory rather than disk - every StorageProvider backend takes a Buffer. */
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Only JPEG, PNG, or WEBP images are allowed', 400));
    }
    cb(null, true);
  },
});

const ALLOWED_DOCUMENT_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

/** Compliance documents (trade license, ID, tax clearance, contracts) - PDFs in addition to the image types uploadImage allows, since scanned licenses/contracts are commonly PDFs. */
export const uploadDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_DOCUMENT_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError('Only PDF, JPEG, PNG, or WEBP files are allowed', 400));
    }
    cb(null, true);
  },
});
