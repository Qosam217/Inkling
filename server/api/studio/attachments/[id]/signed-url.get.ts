import { clampSignedUrlTtl, STUDIO_STORAGE_BUCKET } from '../../../../utils/attachments'
import { requireStudioAdmin } from '../../../../utils/auth'
import { createSupabaseUserClient } from '../../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const config = useRuntimeConfig(event)
  const attachmentId = String(getRouterParam(event, 'id') || '').trim()
  if (!attachmentId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing attachment id.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { data: attachment, error: findErr } = await supabase
    .from('post_attachments')
    .select('id, storage_bucket, storage_path, label')
    .eq('id', attachmentId)
    .eq('owner_id', admin.userId)
    .maybeSingle()

  if (findErr) {
    throw createError({ statusCode: 500, statusMessage: findErr.message })
  }
  if (!attachment || !attachment.storage_path) {
    throw createError({ statusCode: 404, statusMessage: 'Private attachment not found.' })
  }

  const expiresIn = clampSignedUrlTtl(config.studioSignedUrlTtlSeconds)
  const { data: signed, error: signErr } = await supabase.storage
    .from(attachment.storage_bucket || STUDIO_STORAGE_BUCKET)
    .createSignedUrl(attachment.storage_path, expiresIn)

  if (signErr || !signed?.signedUrl) {
    throw createError({ statusCode: 500, statusMessage: signErr?.message || 'Unable to mint signed URL.' })
  }

  return {
    url: signed.signedUrl,
    expiresIn,
    label: attachment.label,
  }
})
