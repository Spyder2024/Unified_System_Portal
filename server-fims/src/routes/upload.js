import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { uploadPhoto, uploadDocument, handleUpload } from '../middleware/upload.js';
const r = Router();
r.use(authenticate);
r.post('/photo', handleUpload(uploadPhoto), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/photos/${req.file.filename}`, filename: req.file.filename });
});
r.post('/document', handleUpload(uploadDocument), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ url: `/uploads/documents/${req.file.filename}`, filename: req.file.filename });
});
export default r;
