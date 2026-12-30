import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const id = String(getRouterParam(event, 'id') || '').trim()
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing post id.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { data: post, error: postErr } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .eq('owner_id', admin.userId)
    .maybeSingle()

  if (postErr) {
    throw createError({ statusCode: 500, statusMessage: postErr.message })
  }
  if (!post) {
    throw createError({ statusCode: 404, statusMessage: 'Post not found.' })
  }

  const { data: attachments, error: attErr } = await supabase
    .from('post_attachments')
    .select('*')
    .eq('post_id', id)
    .eq('owner_id', admin.userId)
    .order('created_at', { ascending: false })

  if (attErr) {
    throw createError({ statusCode: 500, statusMessage: attErr.message })
  }

  return {
    item: post,
    attachments: attachments || [],
  }
})
