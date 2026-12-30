import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

const ALLOWED_KINDS = new Set(['thought', 'research'])
const ALLOWED_DOMAINS = new Set(['engineering', 'programmer', 'personal', 'general'])
const ALLOWED_STATUSES = new Set(['draft', 'archived', 'promoted'])

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const query = getQuery(event)

  let req = supabase
    .from('posts')
    .select('id, owner_id, title, slug, kind, domain, status, summary, body_mdx, tags, external_embeds, promoted_at, created_at, updated_at')
    .eq('owner_id', admin.userId)
    .order('updated_at', { ascending: false })

  const kind = String(query.kind || '').trim()
  if (ALLOWED_KINDS.has(kind)) {
    req = req.eq('kind', kind)
  }

  const domain = String(query.domain || '').trim()
  if (ALLOWED_DOMAINS.has(domain)) {
    req = req.eq('domain', domain)
  }

  const status = String(query.status || '').trim()
  if (ALLOWED_STATUSES.has(status)) {
    req = req.eq('status', status)
  }

  const tag = String(query.tag || '').trim()
  if (tag) {
    req = req.contains('tags', [tag])
  }

  const { data, error } = await req
  if (error) {
    console.error('[studio-api] GET /api/studio/posts query failed:', error.code || 'unknown', error.message)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }

  const search = String(query.q || '').trim().toLowerCase()
  const items = search
    ? (data || []).filter((item) =>
        `${item.title} ${item.summary || ''} ${item.slug} ${(item.tags || []).join(' ')}`
          .toLowerCase()
          .includes(search),
      )
    : (data || [])

  return { items }
})
