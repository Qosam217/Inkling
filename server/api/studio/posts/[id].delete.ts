import { STUDIO_STORAGE_BUCKET } from '../../../utils/attachments'
import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const id = String(getRouterParam(event, 'id') || '').trim()
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing post id.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)

  const { data: attachments } = await supabase
    .from('post_attachments')
    .select('storage_path')
    .eq('post_id', id)
    .eq('owner_id', admin.userId)

  const storagePaths = (attachments || [])
    .map((row) => row.storage_path)
    .filter((p): p is string => Boolean(p))

  if (storagePaths.length > 0) {
    await supabase.storage.from(STUDIO_STORAGE_BUCKET).remove(storagePaths).catch(() => {})
  }

  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', id)
    .eq('owner_id', admin.userId)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})
