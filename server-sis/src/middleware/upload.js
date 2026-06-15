import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const ALLOWED_MIME_TYPES = {
  image: ['image/jpeg', 'image/png', 'image/webp'],
  document: ['application/pdf'],
  any: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
};

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

const getStorage = (folder) => multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '..', '..', 'uploads', folder);
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
    cb(null, uniqueName);
  },
});

const createFilter = (type) => (req, file, cb) => {
  const allowed = ALLOWED_MIME_TYPES[type] || ALLOWED_MIME_TYPES.any;
  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error(`Invalid file type. Allowed: ${allowed.join(', ')}`), false);
  }
};

export const uploadPhoto = multer({
  storage: getStorage('photos'),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: createFilter('image'),
}).single('photo');

export const uploadDocument = multer({
  storage: getStorage('documents'),
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: createFilter('any'),
}).single('document');

export const uploadMultiple = multer({
  storage: getStorage('misc'),
  limits: { fileSize: MAX_FILE_SIZE, files: 5 },
  fileFilter: createFilter('any'),
}).array('files', 5);

// Middleware wrapper with error handling
export const handleUpload = (uploadFn) => (req, res, next) => {
  uploadFn(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'File too large. Max size: 5MB' });
      }
      return res.status(400).json({ error: err.message });
    }
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });
};
