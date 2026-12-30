import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

const ALLOWED_STATUSES = new Set(['active', 'frozen', 'planned', 'completed'])
const ALLOWED_DOMAINS = new Set(['engineering', 'programmer', 'personal', 'general'])

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const query = getQuery(event)

  let req = supabase
    .from('maintenance_items')
    .select('*')
    .eq('owner_id', admin.userId)
    .order('priority', { ascending: true })
    .order('updated_at', { ascending: false })

  const status = String(query.status || '').trim()
  if (ALLOWED_STATUSES.has(status)) {
    req = req.eq('status', status)
  }

  const domain = String(query.domain || '').trim()
  if (ALLOWED_DOMAINS.has(domain)) {
    req = req.eq('domain', domain)
  }

  const { data, error } = await req
  if (error) {
    console.error('[studio-api] GET /api/studio/maintenance query failed:', error.code || 'unknown', error.message)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  return { items: data || [] }
})
