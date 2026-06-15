import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const MAX = 5 * 1024 * 1024;
const IMAGES = ['image/jpeg','image/jpg','image/png','image/webp'];
const DOCS   = [...IMAGES,'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

const storage = (folder) => multer.diskStorage({
  destination: (req, file, cb) => {
    const p = path.join(__dirname, '..', '..', 'uploads', folder);
    if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
    cb(null, p);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

export const uploadPhoto    = multer({ storage: storage('photos'),    limits: { fileSize: MAX }, fileFilter: (r,f,cb) => cb(IMAGES.includes(f.mimetype)?null:new Error('Invalid image type'), IMAGES.includes(f.mimetype)) }).single('photo');
export const uploadDocument = multer({ storage: storage('documents'), limits: { fileSize: MAX }, fileFilter: (r,f,cb) => cb(DOCS.includes(f.mimetype)?null:new Error('Invalid file type'),  DOCS.includes(f.mimetype))   }).single('document');

export const handleUpload = (fn) => (req, res, next) => {
  fn(req, res, (err) => {
    if (err instanceof multer.MulterError) return res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'File too large. Max 5 MB.' : err.message });
    if (err) return res.status(400).json({ error: err.message });
    next();
  });
};
