import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.join(__dirname, '..', '..', 'uploads');

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function createUploader(folder) {
  const storage = multer.diskStorage({
    destination: path.join(UPLOADS_DIR, folder),
    filename: (req, file, cb) => {
      const name = crypto.randomBytes(16).toString('hex') + ALLOWED_TYPES[file.mimetype];
      cb(null, name);
    },
  });

  return multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024, files: 10 },
    fileFilter: (req, file, cb) => {
      if (ALLOWED_TYPES[file.mimetype]) {
        cb(null, true);
      } else {
        cb(new multer.MulterError('LIMIT_UNEXPECTED_FILE', 'type'));
      }
    },
  });
}

export const apartmentUpload = createUploader('apartments');
export const maintenanceUpload = createUploader('maintenance');
