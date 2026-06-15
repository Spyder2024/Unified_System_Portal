/**
 * File Upload Utilities
 * Supports sis, fims, nfs servers.
 * Enforces: type validation, 0-5MB size limit.
 */
import { sisAPI, fimsAPI, nfsAPI } from './index.js';

export const MAX_SIZE_MB = 5;
const MAX_BYTES  = MAX_SIZE_MB * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg','image/jpg','image/png','image/webp','image/gif'];
const DOC_TYPES   = [...IMAGE_TYPES,'application/pdf','application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

export function validateFile(file, type = 'document') {
  if (!file) return 'No file selected';
  if (file.size === 0) return 'File is empty';
  if (file.size > MAX_BYTES) return `File too large (${(file.size/1048576).toFixed(1)} MB). Max: ${MAX_SIZE_MB} MB`;
  const allowed = type === 'image' ? IMAGE_TYPES : DOC_TYPES;
  if (!allowed.includes(file.type))
    return type === 'image'
      ? 'Invalid type. Allowed: JPG, PNG, WEBP, GIF'
      : 'Invalid type. Allowed: PDF, DOC, DOCX, JPG, PNG';
  return null;
}

const getAPI = (server) => {
  const apis = { sis: sisAPI, fims: fimsAPI, nfs: nfsAPI };
  if (!apis[server]) throw new Error(`Unknown upload server: "${server}". Must be sis, fims, or nfs.`);
  return apis[server];
};

export async function uploadPhoto(file, server = 'fims') {
  const err = validateFile(file, 'image');
  if (err) throw new Error(err);
  const fd = new FormData();
  fd.append('photo', file);
  const res = await getAPI(server).post('/upload/photo', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}

export async function uploadDocument(file, server = 'fims') {
  const err = validateFile(file, 'document');
  if (err) throw new Error(err);
  const fd = new FormData();
  fd.append('document', file);
  const res = await getAPI(server).post('/upload/document', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
}
