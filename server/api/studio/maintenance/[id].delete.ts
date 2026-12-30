import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const id = String(getRouterParam(event, 'id') || '').trim()
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing maintenance item id.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { error } = await supabase
    .from('maintenance_items')
    .delete()
    .eq('id', id)
    .eq('owner_id', admin.userId)

  if (error) {
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { ok: true }
})
