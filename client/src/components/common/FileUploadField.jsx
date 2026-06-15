import React, { useRef, useState } from 'react';
import { uploadPhoto, uploadDocument, validateFile, MAX_SIZE_MB } from '../../api/upload.js';
import toast from 'react-hot-toast';

/**
 * FileUploadField — replaces URL-only inputs with actual file upload.
 *
 * Props:
 *  label        {string}           Field label
 *  value        {string}           Current URL value (from DB)
 *  onChange     {(url) => void}    Called with uploaded URL on success
 *  type         {'image'|'document'} Upload type (enforces different MIME rules)
 *  server       {'sis'|'fims'}     Which backend to upload to
 *  accept       {string}           Optional override for <input accept>
 *  preview      {boolean}          Show image preview (default true for images)
 *  note         {string}           Extra note below field
 */
export default function FileUploadField({
  label,
  value,
  onChange,
  type = 'document',
  server = 'fims',
  accept,
  preview = true,
  note,
}) {
  const inputRef   = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError]         = useState(null);

  const isImage = type === 'image';
  const defaultAccept = isImage
    ? 'image/jpeg,image/jpg,image/png,image/webp,image/gif'
    : 'image/jpeg,image/jpg,image/png,image/webp,application/pdf,.doc,.docx';

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side validation
    const validErr = validateFile(file, type);
    if (validErr) {
      setError(validErr);
      toast.error(validErr);
      e.target.value = '';
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const result = isImage
        ? await uploadPhoto(file, server)
        : await uploadDocument(file, server);
      onChange(result.url);
      toast.success('File uploaded successfully');
    } catch (err) {
      const msg = err.response?.data?.error || err.message || 'Upload failed';
      setError(msg);
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const hasValue = !!value;

  return (
    <div>
      {label && <label className="field-label">{label}</label>}

      {/* Image preview */}
      {isImage && preview && hasValue && (
        <div className="mb-2">
          <img
            src={value}
            alt="Preview"
            className="w-20 h-20 rounded-xl object-cover border border-surface-border shadow-card"
            onError={e => { e.target.style.display = 'none'; }}
          />
        </div>
      )}

      {/* Document link */}
      {!isImage && hasValue && (
        <div className="mb-2 flex items-center gap-2">
          <span className="text-xs text-brand-600">📎</span>
          <a href={value} target="_blank" rel="noreferrer"
            className="text-xs text-brand-600 hover:underline truncate max-w-xs">
            {value.split('/').pop() || 'View uploaded file'}
          </a>
        </div>
      )}

      {/* Upload button + hidden input */}
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept={accept || defaultAccept}
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="btn-ghost text-sm py-2 px-4 flex items-center gap-2"
        >
          {uploading
            ? <><span className="animate-spin">⟳</span> Uploading…</>
            : <>{isImage ? '🖼️' : '📎'} {hasValue ? 'Replace File' : 'Upload File'}</>
          }
        </button>
        {hasValue && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="text-xs text-red-500 hover:text-red-700 transition-colors"
            title="Remove file"
          >
            ✕ Remove
          </button>
        )}
        <span className="text-xs text-ink-faint">Max {MAX_SIZE_MB} MB</span>
      </div>

      {/* Error */}
      {error && <p className="text-red-500 text-xs mt-1">⚠️ {error}</p>}
      {note  && <p className="text-ink-faint text-xs mt-1">{note}</p>}
    </div>
  );
}
