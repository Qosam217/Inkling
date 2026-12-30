import crypto from 'node:crypto'

export const STUDIO_STORAGE_BUCKET = 'studio-private-assets'
export const MAX_ATTACHMENT_BYTES = 52_428_800 // 50 MiB

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/csv',
  'text/plain',
  'application/json',
  'application/vnd.apache.parquet',
  'application/octet-stream',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'image/png',
  'image/jpeg',
  'image/webp',
])

export const ALLOWED_BINARY_EXTENSIONS = new Set([
  '.parquet',
  '.npy',
  '.npz',
  '.h5',
  '.hdf5',
  '.dat',
])

export const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.csv',
  '.txt',
  '.json',
  '.parquet',
  '.xlsx',
  '.zip',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.npy',
  '.npz',
  '.h5',
  '.hdf5',
  '.dat',
])

export function getLowerExtension(filename: string): string {
  const base = String(filename || '').split(/[\\/]/).pop() || ''
  const idx = base.lastIndexOf('.')
  return idx >= 0 ? base.slice(idx).toLowerCase() : ''
}

export function sanitizeFilename(filename: string): string {
  const rawBase = String(filename || 'attachment').split(/[\\/]/).pop() || 'attachment'
  const cleaned = rawBase
    .replaceAll('..', '')
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')
    .slice(0, 120)
  return cleaned || 'attachment'
}

export function validateAttachmentFile(input: {
  filename: string
  mimeType: string
  sizeBytes: number
}): { ok: true; sanitizedName: string; extension: string } | { ok: false; reason: string } {
  const sanitizedName = sanitizeFilename(input.filename)
  const extension = getLowerExtension(sanitizedName)
  const mime = String(input.mimeType || '').toLowerCase().trim()

  if (input.sizeBytes <= 0) {
    return { ok: false, reason: 'File is empty.' }
  }

  if (input.sizeBytes > MAX_ATTACHMENT_BYTES) {
    return { ok: false, reason: 'File exceeds the 50 MiB upload limit.' }
  }

  if (!ALLOWED_MIME_TYPES.has(mime)) {
    return { ok: false, reason: `Unsupported MIME type: ${mime || 'unknown'}.` }
  }

  if (!extension || !ALLOWED_EXTENSIONS.has(extension)) {
    return { ok: false, reason: `Unsupported file extension: ${extension || 'none'}.` }
  }

  if (mime === 'application/octet-stream' && !ALLOWED_BINARY_EXTENSIONS.has(extension)) {
    return {
      ok: false,
      reason: `Binary MIME type requires an approved dataset extension (${Array.from(ALLOWED_BINARY_EXTENSIONS).join(', ')}).`,
    }
  }

  return { ok: true, sanitizedName, extension }
}

export function buildPrivateStoragePath(ownerId: string, postId: string, sanitizedName: string): string {
  const id = crypto.randomUUID()
  return `${ownerId}/${postId}/${id}-${sanitizedName}`
}

export function computeSha256Hex(buffer: Buffer): string {
  return crypto.createHash('sha256').update(buffer).digest('hex')
}

export function inferAttachmentType(extension: string): 'pdf' | 'dataset' | 'other' {
  if (extension === '.pdf') return 'pdf'
  if (['.csv', '.json', '.parquet', '.xlsx', '.npy', '.npz', '.h5', '.hdf5', '.dat'].includes(extension)) {
    return 'dataset'
  }
  return 'other'
}

export function clampSignedUrlTtl(raw: unknown): number {
  const num = Number(raw)
  if (!Number.isFinite(num)) return 180
  return Math.max(60, Math.min(300, Math.round(num)))
}
