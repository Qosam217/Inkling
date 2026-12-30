import { STUDIO_STORAGE_BUCKET } from '../../../utils/attachments'
import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const attachmentId = String(getRouterParam(event, 'id') || '').trim()
  if (!attachmentId) {
    throw createError({ statusCode: 400, statusMessage: 'Missing attachment id.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { data: attachment, error: findErr } = await supabase
    .from('post_attachments')
    .select('id, storage_bucket, storage_path')
    .eq('id', attachmentId)
    .eq('owner_id', admin.userId)
    .maybeSingle()

  if (findErr) {
    throw createError({ statusCode: 500, statusMessage: findErr.message })
  }
  if (!attachment) {
    throw createError({ statusCode: 404, statusMessage: 'Attachment not found.' })
  }

  if (attachment.storage_path) {
    await supabase.storage
      .from(attachment.storage_bucket || STUDIO_STORAGE_BUCKET)
      .remove([attachment.storage_path])
      .catch(() => {})
  }

  const { error: delErr } = await supabase
    .from('post_attachments')
    .delete()
    .eq('id', attachmentId)
    .eq('owner_id', admin.userId)

  if (delErr) {
    throw createError({ statusCode: 500, statusMessage: delErr.message })
  }

  return { ok: true }
})
