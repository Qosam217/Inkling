import {
  buildPrivateStoragePath,
  computeSha256Hex,
  inferAttachmentType,
  STUDIO_STORAGE_BUCKET,
  validateAttachmentFile,
} from '../../../../utils/attachments'
import { requireStudioAdmin } from '../../../../utils/auth'
import { createSupabaseUserClient } from '../../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const postId = String(getRouterParam(event, 'id') || '').trim()
  if (!postId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing post id.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { data: post, error: postErr } = await supabase
    .from('posts')
    .select('id')
    .eq('id', postId)
    .eq('owner_id', admin.userId)
    .maybeSingle()

  if (postErr || !post) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found.' })
  }

  const parts = await readMultipartFormData(event)
  const filePart = parts?.find((part) => part.name === 'file' && part.data)
  const labelPart = parts?.find((part) => part.name === 'label' && part.data)

  if (!filePart || !filePart.data) {
    throw createError({ statusCode: 400, statusMessage: 'Missing file field in multipart upload.' })
  }

  const originalFilename = filePart.filename || 'attachment'
  const mimeType = filePart.type || 'application/octet-stream'
  const sizeBytes = filePart.data.byteLength

  const check = validateAttachmentFile({ filename: originalFilename, mimeType, sizeBytes })
  if (!check.ok) {
    throw createError({ statusCode: 400, statusMessage: check.reason })
  }

  const storagePath = buildPrivateStoragePath(admin.userId, postId, check.sanitizedName)
  const sha256Hex = computeSha256Hex(filePart.data)

  const { error: uploadErr } = await supabase.storage
    .from(STUDIO_STORAGE_BUCKET)
    .upload(storagePath, filePart.data, {
      contentType: mimeType,
      upsert: false,
    })

  if (uploadErr) {
    throw createError({ statusCode: 500, statusMessage: `Storage upload failed: ${uploadErr.message}` })
  }

  const label = (labelPart?.data?.toString('utf8') || '').trim() || originalFilename
  const attachmentType = inferAttachmentType(check.extension)

  const { data: inserted, error: insertErr } = await supabase
    .from('post_attachments')
    .insert({
      post_id: postId,
      owner_id: admin.userId,
      attachment_type: attachmentType,
      label: label.slice(0, 160),
      storage_bucket: STUDIO_STORAGE_BUCKET,
      storage_path: storagePath,
      mime_type: mimeType,
      size_bytes: sizeBytes,
      sha256_hex: sha256Hex,
      metadata: {
        original_filename: originalFilename,
        extension: check.extension.replace(/^\./, ''),
      },
    })
    .select('*')
    .single()

  if (insertErr) {
    await supabase.storage.from(STUDIO_STORAGE_BUCKET).remove([storagePath]).catch(() => {})
    throw createError({ statusCode: 500, statusMessage: insertErr.message })
  }

  setResponseStatus(event, 201)
  return { item: inserted }
})
