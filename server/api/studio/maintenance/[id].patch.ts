import { z } from 'zod'
import { requireStudioAdmin } from '../../../utils/auth'
import { createSupabaseUserClient } from '../../../utils/supabase'

const updateMaintenanceSchema = z.object({
  project_name: z.string().trim().min(1).max(160).optional(),
  project_slug: z.string().trim().min(1).max(160).optional(),
  domain: z.enum(['engineering', 'programmer', 'personal', 'general']).optional(),
  status: z.enum(['active', 'frozen', 'planned', 'completed']).optional(),
  current_phase: z.string().trim().max(240).optional().nullable(),
  next_milestone: z.string().trim().max(500).optional().nullable(),
  blocker_notes: z.string().trim().max(2000).optional().nullable(),
  repo_url: z.string().trim().url().refine((u) => u.startsWith('https://'), {
    message: 'Repository URL must use HTTPS.',
  }).optional().nullable().or(z.literal('')),
  target_review_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable().or(z.literal('')),
  priority: z.coerce.number().int().min(1).max(5).optional(),
})

function normalizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140)
}

export default defineEventHandler(async (event) => {
  const admin = await requireStudioAdmin(event)
  const id = String(getRouterParam(event, 'id') || '').trim()
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'Missing maintenance item id.' })
  }

  const body = await readBody(event)
  const parsed = updateMaintenanceSchema.safeParse(body)
  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message || 'Invalid update payload.',
    })
  }

  const patch: Record<string, unknown> = {}
  if (parsed.data.project_name !== undefined) patch.project_name = parsed.data.project_name
  if (parsed.data.project_slug !== undefined) {
    const slug = normalizeSlug(parsed.data.project_slug)
    if (!slug) throw createError({ statusCode: 400, statusMessage: 'Invalid project slug.' })
    patch.project_slug = slug
  }
  if (parsed.data.domain !== undefined) patch.domain = parsed.data.domain
  if (parsed.data.status !== undefined) patch.status = parsed.data.status
  if (parsed.data.current_phase !== undefined) patch.current_phase = parsed.data.current_phase || null
  if (parsed.data.next_milestone !== undefined) patch.next_milestone = parsed.data.next_milestone || null
  if (parsed.data.blocker_notes !== undefined) patch.blocker_notes = parsed.data.blocker_notes || null
  if (parsed.data.repo_url !== undefined) patch.repo_url = parsed.data.repo_url || null
  if (parsed.data.target_review_date !== undefined) patch.target_review_date = parsed.data.target_review_date || null
  if (parsed.data.priority !== undefined) patch.priority = parsed.data.priority

  if (Object.keys(patch).length === 0) {
    throw createError({ statusCode: 400, statusMessage: 'No valid fields to update.' })
  }

  const supabase = createSupabaseUserClient(admin.accessToken, event)
  const { data, error } = await supabase
    .from('maintenance_items')
    .update(patch)
    .eq('id', id)
    .eq('owner_id', admin.userId)
    .select('*')
    .maybeSingle()

  if (error) {
    throw createError({
      statusCode: error.code === '23505' ? 409 : 500,
      statusMessage: error.code === '23505' ? 'Project slug already exists.' : error.message,
    })
  }
  if (!data) {
    throw createError({ statusCode: 404, statusMessage: 'Maintenance item not found.' })
  }

  return { item: data }
})
